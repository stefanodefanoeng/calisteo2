package it.sdf.calisteo2.dto.clienti;

import it.sdf.calisteo2.entity.Utente;
import it.sdf.calisteo2.entity.enums.StatoCliente;

public record ClienteResponse(Long id, String nome, String cognome, String email, StatoCliente stato) {
    public static ClienteResponse from(Utente utente) {
        return new ClienteResponse(utente.getId(), utente.getNome(), utente.getCognome(),
                utente.getEmail(), utente.getStato());
    }
}
