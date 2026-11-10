package it.sdf.calisteo2.controller;

import it.sdf.calisteo2.dto.auth.AutenticazioneResponse;
import it.sdf.calisteo2.dto.auth.LoginRequest;
import it.sdf.calisteo2.dto.auth.RegistrazioneRequest;
import it.sdf.calisteo2.dto.auth.UtenteResponse;
import it.sdf.calisteo2.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<UtenteResponse> registra(@Valid @RequestBody RegistrazioneRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.registra(request));
    }

    @PostMapping("/login")
    public AutenticazioneResponse autentica(@Valid @RequestBody LoginRequest request) {
        return authService.autentica(request);
    }
}
