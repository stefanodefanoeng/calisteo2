package it.sdf.calisteo2.dto.auth;

import it.sdf.calisteo2.entity.enums.Ruolo;
import it.sdf.calisteo2.entity.enums.Sesso;
import it.sdf.calisteo2.entity.enums.StatoCliente;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record UtenteResponse(
        Long id,
        String nome,
        String cognome,
        LocalDate dataNascita,
        Sesso sesso,
        String email,
        Ruolo ruolo,
        StatoCliente stato,
        LocalDateTime dataRegistrazione) {
}
