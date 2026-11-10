package it.sdf.calisteo2.dto.auth;

public record AutenticazioneResponse(
        String accessToken,
        String tokenType,
        long expiresInSeconds,
        UtenteResponse utente) {
}
