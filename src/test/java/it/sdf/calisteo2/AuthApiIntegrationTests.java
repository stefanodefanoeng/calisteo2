package it.sdf.calisteo2;

import static org.assertj.core.api.Assertions.assertThat;

import it.sdf.calisteo2.dto.auth.AutenticazioneResponse;
import it.sdf.calisteo2.dto.auth.LoginRequest;
import it.sdf.calisteo2.dto.auth.RegistrazioneRequest;
import it.sdf.calisteo2.dto.auth.UtenteResponse;
import it.sdf.calisteo2.entity.Utente;
import it.sdf.calisteo2.entity.enums.Sesso;
import it.sdf.calisteo2.entity.enums.StatoCliente;
import it.sdf.calisteo2.repository.UtenteRepository;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.resttestclient.TestRestTemplate;
import org.springframework.boot.resttestclient.autoconfigure.AutoConfigureTestRestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureTestRestTemplate
class AuthApiIntegrationTests {

    private static final String PASSWORD = "password-di-test-123";

    @Autowired
    private TestRestTemplate restTemplate;

    @Autowired
    private UtenteRepository utenteRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private DataSource dataSource;

    @Test
    void demoAccountsRespectLoginStatusWithSeededPasswords() throws Exception {
        try (var connection = dataSource.getConnection();
                var statement = connection.createStatement()) {
            try {
                for (String sql : Files.readString(Path.of("data", "popola_tabelle.sql")).split(";")) {
                    if (!sql.isBlank()) {
                        statement.execute(sql);
                    }
                }
                ResponseEntity<AutenticazioneResponse> login = restTemplate.postForEntity(
                        "/api/auth/login", new LoginRequest("admin@admin.it", "12345678"),
                        AutenticazioneResponse.class);
                assertThat(login.getStatusCode()).isEqualTo(HttpStatus.OK);
                assertThat(login.getBody()).isNotNull();
                assertThat(login.getBody().accessToken()).isNotBlank();
                for (String email : new String[]{"sara.neri@example.test", "paolo.galli@example.test"}) {
                    Utente cliente = utenteRepository.findByEmailIgnoreCase(email).orElseThrow();
                    assertThat(cliente.getRuolo()).isEqualTo(it.sdf.calisteo2.entity.enums.Ruolo.CLIENTE);
                    ResponseEntity<String> blocked = restTemplate.postForEntity(
                            "/api/auth/login", new LoginRequest(email, "12345678"), String.class);
                    assertThat(blocked.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
                    assertThat(blocked.getBody()).contains(
                            cliente.getStato() == StatoCliente.SOSPESO ? "sospeso" : "scaduto");
                }
                ResponseEntity<AutenticazioneResponse> expiring = restTemplate.postForEntity(
                        "/api/auth/login", new LoginRequest("elena.costa@example.test", "12345678"),
                        AutenticazioneResponse.class);
                assertThat(expiring.getStatusCode()).isEqualTo(HttpStatus.OK);
                assertThat(expiring.getBody()).isNotNull();
                assertThat(expiring.getBody().accessToken()).isNotBlank();
                assertThat(expiring.getBody().utente().stato()).isEqualTo(StatoCliente.IN_SCADENZA);
                assertThat(expiring.getBody().utente().ruolo())
                        .isEqualTo(it.sdf.calisteo2.entity.enums.Ruolo.CLIENTE);
            } finally {
                statement.executeUpdate("DELETE FROM utenti WHERE email IN "
                        + "('admin@admin.it', 'giulia.verdi@example.test', 'luca.rossi@example.test', "
                        + "'sara.neri@example.test', 'paolo.galli@example.test', 'elena.costa@example.test')");
            }
        }
    }

    @Test
    void swaggerDocumentationIsPublic() {
        ResponseEntity<String> ui = restTemplate.getForEntity("/swagger-ui/index.html", String.class);
        assertThat(ui.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(ui.getBody()).contains("swagger-ui");

        ResponseEntity<String> initializer = restTemplate.getForEntity(
                "/swagger-ui/swagger-initializer.js", String.class);
        assertThat(initializer.getStatusCode()).isEqualTo(HttpStatus.OK);

        ResponseEntity<String> config = restTemplate.getForEntity("/v3/api-docs/swagger-config", String.class);
        assertThat(config.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(config.getBody()).contains("/v3/api-docs");

        ResponseEntity<String> apiDocs = restTemplate.getForEntity("/v3/api-docs", String.class);
        assertThat(apiDocs.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(apiDocs.getBody()).contains("\"openapi\"", "/api/auth/login", "/api/auth/register");
    }

    @Test
    void registrationNormalizesNamesBeforeReturningAndPersistingThem() {
        String[][] casi = {
            {"  mArIa   tErEsA ", "della chiesa", "Maria Teresa", "Della Chiesa"},
            {"d'AMICO", "anna-maria", "D'Amico", "Anna-Maria"}
        };

        for (String[] caso : casi) {
            String email = newEmail();
            RegistrazioneRequest request = new RegistrazioneRequest(
                    caso[0],
                    caso[1],
                    LocalDate.now().minusYears(25),
                    Sesso.FEMMINA,
                    email,
                    PASSWORD);

            ResponseEntity<UtenteResponse> registration = restTemplate.postForEntity(
                    "/api/auth/register", request, UtenteResponse.class);

            assertThat(registration.getStatusCode()).isEqualTo(HttpStatus.CREATED);
            assertThat(registration.getBody()).isNotNull();
            assertThat(registration.getBody().nome()).isEqualTo(caso[2]);
            assertThat(registration.getBody().cognome()).isEqualTo(caso[3]);

            Utente persisted = utenteRepository.findByEmailIgnoreCase(email).orElseThrow();
            assertThat(persisted.getNome()).isEqualTo(caso[2]);
            assertThat(persisted.getCognome()).isEqualTo(caso[3]);
        }
    }

    @Test
    void registrationAndLoginIssueTokenAndProtectOtherRoutes() {
        String email = newEmail();
        RegistrazioneRequest request = registrationRequest(email);

        LocalDateTime beforeRegistration = LocalDateTime.now().minusSeconds(1);
        ResponseEntity<UtenteResponse> registration = restTemplate.postForEntity(
                "/api/auth/register", request, UtenteResponse.class);
        LocalDateTime afterRegistration = LocalDateTime.now().plusSeconds(1);

        assertThat(registration.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(registration.getBody()).isNotNull();
        assertThat(registration.getBody().ruolo()).isEqualTo(it.sdf.calisteo2.entity.enums.Ruolo.CLIENTE);
        assertThat(registration.getBody().stato()).isEqualTo(StatoCliente.DA_ATTIVARE);
        assertThat(registration.getBody().dataRegistrazione()).isNotNull();
        assertThat(registration.getBody().toString()).doesNotContain(PASSWORD);

        Utente utente = utenteRepository.findByEmailIgnoreCase(email).orElseThrow();
        assertThat(utente.getStato()).isEqualTo(StatoCliente.DA_ATTIVARE);
        assertThat(utente.getCreatedAt()).isNotNull()
                .isBetween(beforeRegistration, afterRegistration)
                .isEqualTo(utente.getDataRegistrazione());
        assertThat(utente.getCreatedBy()).isNull();
        assertThat(passwordEncoder.matches(PASSWORD, utente.getPassword())).isTrue();

        ResponseEntity<String> pendingLogin = restTemplate.postForEntity(
                "/api/auth/login", new LoginRequest(email, PASSWORD), String.class);
        assertThat(pendingLogin.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(pendingLogin.getBody()).contains("attivazione");

        utente.setStato(StatoCliente.ATTIVO);
        utenteRepository.saveAndFlush(utente);
        ResponseEntity<AutenticazioneResponse> login = restTemplate.postForEntity(
                "/api/auth/login", new LoginRequest(email.toUpperCase(Locale.ROOT), PASSWORD),
                AutenticazioneResponse.class);

        assertThat(login.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(login.getBody()).isNotNull();
        assertThat(login.getBody().accessToken()).isNotBlank();
        assertThat(login.getBody().tokenType()).isEqualTo("Bearer");
        assertThat(login.getBody().expiresInSeconds()).isEqualTo(900);

        ResponseEntity<String> invalidPassword = restTemplate.postForEntity(
                "/api/auth/login", new LoginRequest(email, "password-errata"), String.class);
        assertThat(invalidPassword.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);

        ResponseEntity<String> unauthenticated = restTemplate.getForEntity("/api/protected", String.class);
        assertThat(unauthenticated.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);

        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(login.getBody().accessToken());
        ResponseEntity<String> authenticated = restTemplate.exchange(
                "/api/protected", HttpMethod.GET, new HttpEntity<>(headers), String.class);
        assertThat(authenticated.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);

        ResponseEntity<String> duplicate = restTemplate.postForEntity(
                "/api/auth/register", registrationRequest(email.toUpperCase(Locale.ROOT)), String.class);
        assertThat(duplicate.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void loginAllowsExpiringAccountsAndExplainsBlockedStates() {
        String email = newEmail();
        restTemplate.postForEntity("/api/auth/register", registrationRequest(email), String.class);
        Utente utente = utenteRepository.findByEmailIgnoreCase(email).orElseThrow();

        utente.setStato(StatoCliente.IN_SCADENZA);
        utenteRepository.saveAndFlush(utente);
        ResponseEntity<AutenticazioneResponse> expiringLogin = restTemplate.postForEntity(
                "/api/auth/login", new LoginRequest(email, PASSWORD), AutenticazioneResponse.class);
        assertThat(expiringLogin.getStatusCode()).isEqualTo(HttpStatus.OK);

        utente.setStato(StatoCliente.SCADUTO);
        utenteRepository.saveAndFlush(utente);
        ResponseEntity<String> expiredLogin = restTemplate.postForEntity(
                "/api/auth/login", new LoginRequest(email, PASSWORD), String.class);
        assertThat(expiredLogin.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(expiredLogin.getBody()).contains("scaduto");

        utente.setStato(StatoCliente.SOSPESO);
        utenteRepository.saveAndFlush(utente);
        ResponseEntity<String> suspendedLogin = restTemplate.postForEntity(
                "/api/auth/login", new LoginRequest(email, PASSWORD), String.class);
        assertThat(suspendedLogin.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(suspendedLogin.getBody()).contains("sospeso");
    }

    private RegistrazioneRequest registrationRequest(String email) {
        return new RegistrazioneRequest(
                "Ada",
                "Rossi",
                LocalDate.now().minusYears(25),
                Sesso.FEMMINA,
                email,
                PASSWORD);
    }

    private String newEmail() {
        return UUID.randomUUID() + "@example.test";
    }
}
