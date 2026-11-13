package it.sdf.calisteo2.service;

import it.sdf.calisteo2.dto.auth.AutenticazioneResponse;
import it.sdf.calisteo2.dto.auth.LoginRequest;
import it.sdf.calisteo2.dto.auth.RegistrazioneRequest;
import it.sdf.calisteo2.dto.auth.UtenteResponse;
import it.sdf.calisteo2.entity.Utente;
import it.sdf.calisteo2.entity.enums.Ruolo;
import it.sdf.calisteo2.entity.enums.StatoCliente;
import it.sdf.calisteo2.repository.UtenteRepository;
import it.sdf.calisteo2.service.exception.AccountStatoNonAbilitatoException;
import it.sdf.calisteo2.service.exception.EmailGiaRegistrataException;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UtenteRepository utenteRepository;
    private final AuthenticationManager authenticationManager;
    private final JwtEncoder jwtEncoder;
    private final PasswordEncoder passwordEncoder;
    private final Duration jwtExpiration;

    public AuthService(
            UtenteRepository utenteRepository,
            AuthenticationManager authenticationManager,
            JwtEncoder jwtEncoder,
            PasswordEncoder passwordEncoder,
            @Value("${app.jwt.expiration}") Duration jwtExpiration) {
        this.utenteRepository = utenteRepository;
        this.authenticationManager = authenticationManager;
        this.jwtEncoder = jwtEncoder;
        this.passwordEncoder = passwordEncoder;
        if (jwtExpiration.isZero() || jwtExpiration.isNegative()) {
            throw new IllegalArgumentException("La durata del token JWT deve essere positiva.");
        }
        this.jwtExpiration = jwtExpiration;
    }

    @Transactional
    public UtenteResponse registra(RegistrazioneRequest request) {
        String email = normalizzaEmail(request.email());
        if (utenteRepository.existsByEmailIgnoreCase(email)) {
            throw new EmailGiaRegistrataException();
        }

        Utente utente = new Utente();
        utente.setNome(normalizzaNome(request.nome()));
        utente.setCognome(normalizzaNome(request.cognome()));
        utente.setDataNascita(request.dataNascita());
        utente.setSesso(request.sesso());
        utente.setEmail(email);
        utente.setPassword(passwordEncoder.encode(request.password()));
        utente.setRuolo(Ruolo.CLIENTE);
        utente.setStato(StatoCliente.DA_ATTIVARE);
        LocalDateTime createdAt = LocalDateTime.now();
        utente.setDataRegistrazione(createdAt);
        utente.setCreatedAt(createdAt);

        try {
            return toResponse(utenteRepository.saveAndFlush(utente));
        } catch (DataIntegrityViolationException exception) {
            throw new EmailGiaRegistrataException();
        }
    }

    @Transactional(readOnly = true)
    public AutenticazioneResponse autentica(LoginRequest request) {
        String email = normalizzaEmail(request.email());
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(email, request.password()));

        Utente utente = utenteRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new IllegalStateException("Utente autenticato non trovato."));

        if (utente.getStato() == StatoCliente.DA_ATTIVARE) {
            throw new AccountStatoNonAbilitatoException(
                    "L'account è in attesa di attivazione. Contatta la palestra per ricevere assistenza.");
        }
        if (utente.getStato() == StatoCliente.SCADUTO) {
            throw new AccountStatoNonAbilitatoException("L'account è scaduto. Contatta la palestra per rinnovare l'iscrizione.");
        }
        if (utente.getStato() == StatoCliente.SOSPESO) {
            throw new AccountStatoNonAbilitatoException("L'account è sospeso. Contatta la palestra per ricevere assistenza.");
        }

        Instant issuedAt = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("calisteo2")
                .issuedAt(issuedAt)
                .expiresAt(issuedAt.plus(jwtExpiration))
                .subject(utente.getEmail())
                .claim("roles", List.of(utente.getRuolo().name()))
                .claim("status", utente.getStato().name())
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        String accessToken = jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();

        return new AutenticazioneResponse(
                accessToken,
                "Bearer",
                jwtExpiration.toSeconds(),
                toResponse(utente));
    }

    private String normalizzaEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private String normalizzaNome(String valore) {
        String minuscolo = valore.toLowerCase(Locale.ROOT);
        StringBuilder risultato = new StringBuilder(minuscolo.length());
        boolean maiuscolaProssimoCarattere = true;
        boolean spazioInAttesa = false;

        for (int indice = 0; indice < minuscolo.length();) {
            int carattere = minuscolo.codePointAt(indice);
            indice += Character.charCount(carattere);

            if (Character.isWhitespace(carattere)) {
                spazioInAttesa = risultato.length() > 0;
                continue;
            }

            if (spazioInAttesa) {
                risultato.append(' ');
                maiuscolaProssimoCarattere = true;
                spazioInAttesa = false;
            }

            risultato.appendCodePoint(
                    maiuscolaProssimoCarattere ? Character.toUpperCase(carattere) : carattere);
            maiuscolaProssimoCarattere = carattere == '\'' || carattere == '’' || carattere == '-';
        }

        return risultato.toString();
    }

    private UtenteResponse toResponse(Utente utente) {
        return new UtenteResponse(
                utente.getId(),
                utente.getNome(),
                utente.getCognome(),
                utente.getDataNascita(),
                utente.getSesso(),
                utente.getEmail(),
                utente.getRuolo(),
                utente.getStato(),
                utente.getDataRegistrazione());
    }
}
