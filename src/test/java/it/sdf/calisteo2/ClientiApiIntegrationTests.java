package it.sdf.calisteo2;

import static org.assertj.core.api.Assertions.assertThat;

import it.sdf.calisteo2.dto.clienti.ClientiPageResponse;
import it.sdf.calisteo2.entity.Utente;
import it.sdf.calisteo2.entity.enums.Ruolo;
import it.sdf.calisteo2.entity.enums.Sesso;
import it.sdf.calisteo2.entity.enums.StatoCliente;
import it.sdf.calisteo2.repository.UtenteRepository;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.resttestclient.TestRestTemplate;
import org.springframework.boot.resttestclient.autoconfigure.AutoConfigureTestRestTemplate;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureTestRestTemplate
class ClientiApiIntegrationTests {
    @Autowired private TestRestTemplate rest;
    @Autowired private UtenteRepository repository;
    @Autowired private JwtEncoder encoder;
    private final List<Long> created = new ArrayList<>();

    @AfterEach
    void cleanup() {
        repository.deleteAllById(created);
    }

    @Test
    void requiresAdministrator() {
        assertThat(rest.getForEntity("/api/admin/clienti", String.class).getStatusCode())
                .isEqualTo(HttpStatus.UNAUTHORIZED);
        for (Ruolo role : List.of(Ruolo.CLIENTE, Ruolo.ISTRUTTORE)) {
            assertThat(get("/api/admin/clienti", role, String.class).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        }
        assertThat(get("/api/admin/clienti", Ruolo.AMMINISTRATORE, String.class).getStatusCode()).isEqualTo(HttpStatus.OK);
    }

    @Test
    void filtersPaginatesAndReturnsOnlyPublicClientFields() {
        String prefix = UUID.randomUUID().toString();
        for (int i = 0; i < 15; i++) {
            create(prefix, String.format("N%02d", i), "Rossi", Ruolo.CLIENTE,
                    StatoCliente.values()[i % StatoCliente.values().length]);
        }
        create(prefix, "Other", "Rossi", Ruolo.ISTRUTTORE, StatoCliente.ATTIVO);
        var first = get("/api/admin/clienti?ricerca=" + prefix, Ruolo.AMMINISTRATORE, ClientiPageResponse.class).getBody();
        assertThat(first).isNotNull();
        assertThat(first.totaleElementi()).isEqualTo(15);
        assertThat(first.totalePagine()).isEqualTo(2);
        assertThat(first.clienti()).hasSize(10);
        assertThat(first.clienti().getFirst().nome()).isEqualTo("N00");
        var second = get("/api/admin/clienti?ricerca=" + prefix + "&pagina=1", Ruolo.AMMINISTRATORE, ClientiPageResponse.class).getBody();
        assertThat(second.clienti()).hasSize(5);
        assertThat(second.clienti().getFirst().nome()).isEqualTo("N10");
        for (StatoCliente stato : StatoCliente.values()) {
            var filtered = get("/api/admin/clienti?ricerca=" + prefix + "&stato=" + stato,
                    Ruolo.AMMINISTRATORE, ClientiPageResponse.class).getBody();
            assertThat(filtered.totaleElementi()).isEqualTo(3);
            assertThat(filtered.clienti()).allMatch(c -> c.stato() == stato);
        }
        var beyond = get("/api/admin/clienti?ricerca=" + prefix + "&pagina=2",
                Ruolo.AMMINISTRATORE, ClientiPageResponse.class).getBody();
        assertThat(beyond.clienti()).isEmpty();
        assertThat(beyond.totaleElementi()).isEqualTo(15);
        String json = get("/api/admin/clienti?ricerca=" + prefix, Ruolo.AMMINISTRATORE, String.class).getBody();
        assertThat(json).doesNotContain("password", "dataNascita", "ruolo", "dataRegistrazione");
    }

    @Test
    void searchIsCaseInsensitiveAndTreatsWildcardsLiterally() {
        String prefix = UUID.randomUUID().toString();
        create(prefix, "ÈLENA", "Rossi", Ruolo.CLIENTE, StatoCliente.ATTIVO);
        create(prefix, "Unique%_!Marker", "Rossi", Ruolo.CLIENTE, StatoCliente.ATTIVO);
        create(prefix, "Unique_Marker", "Rossi", Ruolo.CLIENTE, StatoCliente.ATTIVO);
        create(prefix, "Unique!Marker", "Rossi", Ruolo.CLIENTE, StatoCliente.ATTIVO);
        create(prefix, "UniqueXYZMarker", "Rossi", Ruolo.CLIENTE, StatoCliente.ATTIVO);
        assertThat(get("/api/admin/clienti?ricerca=èlena", Ruolo.AMMINISTRATORE, ClientiPageResponse.class)
                .getBody().clienti()).anyMatch(c -> c.email().startsWith(prefix));
        for (String search : List.of("Unique%", "Unique_", "Unique!")) {
            var matches = get("/api/admin/clienti?ricerca=" + search, Ruolo.AMMINISTRATORE, ClientiPageResponse.class)
                    .getBody().clienti();
            assertThat(matches).anyMatch(c -> c.email().startsWith(prefix) && c.nome().startsWith(search));
            assertThat(matches).noneMatch(c -> c.nome().equals("UniqueXYZMarker"));
        }
    }

    @Test
    void rejectsInvalidParameters() {
        for (String query : List.of("pagina=-1", "dimensione=0", "dimensione=101", "pagina=abc",
                "pagina=2147483647", "stato=INVALIDO", "ricerca=" + "a".repeat(101))) {
            assertThat(get("/api/admin/clienti?" + query, Ruolo.AMMINISTRATORE, String.class).getStatusCode())
                    .as(query).isEqualTo(HttpStatus.BAD_REQUEST);
        }
    }

    private void create(String prefix, String nome, String cognome, Ruolo role, StatoCliente stato) {
        Utente user = new Utente();
        user.setNome(nome);
        user.setCognome(cognome);
        user.setEmail(prefix + "-" + UUID.randomUUID() + "@example.test");
        user.setPassword("test-only");
        user.setDataNascita(LocalDate.of(1990, 1, 1));
        user.setSesso(Sesso.ALTRO);
        user.setRuolo(role);
        user.setStato(stato);
        user.setDataRegistrazione(LocalDateTime.now());
        created.add(repository.saveAndFlush(user).getId());
    }

    private <T> org.springframework.http.ResponseEntity<T> get(String url, Ruolo role, Class<T> type) {
        Instant now = Instant.now();
        var claims = JwtClaimsSet.builder().issuer("calisteo2").subject("test@example.test")
                .issuedAt(now).expiresAt(now.plusSeconds(60)).claim("roles", List.of(role.name())).build();
        var token = encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
        var headers = new HttpHeaders();
        headers.setBearerAuth(token);
        return rest.exchange(url, HttpMethod.GET, new HttpEntity<>(headers), type);
    }
}
