package it.sdf.calisteo2.service;

import it.sdf.calisteo2.dto.clienti.ClienteResponse;
import it.sdf.calisteo2.dto.clienti.ClientiPageResponse;
import it.sdf.calisteo2.entity.enums.Ruolo;
import it.sdf.calisteo2.entity.enums.StatoCliente;
import it.sdf.calisteo2.repository.UtenteRepository;
import jakarta.persistence.EntityManager;
import java.util.Locale;
import org.hibernate.Session;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.sqlite.Function;
import org.sqlite.SQLiteConnection;

@Service
public class ClientiService {
    private final UtenteRepository repository;
    private final EntityManager entityManager;

    public ClientiService(UtenteRepository repository, EntityManager entityManager) {
        this.repository = repository;
        this.entityManager = entityManager;
    }

    @Transactional(readOnly = true)
    public ClientiPageResponse cerca(int pagina, int dimensione, String ricerca, StatoCliente stato) {
        entityManager.unwrap(Session.class).doWork(connection ->
                Function.create(connection.unwrap(SQLiteConnection.class), "unicode_lower", new Function() {
                    @Override
                    protected void xFunc() throws java.sql.SQLException {
                        String value = value_text(0);
                        if (value == null) result();
                        else result(value.toLowerCase(Locale.ROOT));
                    }
                }));
        String literal = ricerca.toLowerCase(Locale.ROOT).replace("!", "!!").replace("%", "!%").replace("_", "!_");
        var pageable = PageRequest.of(pagina, dimensione,
                Sort.by("cognome").ascending().and(Sort.by("nome").ascending()).and(Sort.by("id").ascending()));
        return ClientiPageResponse.from(repository.cercaClienti(Ruolo.CLIENTE, stato, "%" + literal + "%", pageable)
                .map(ClienteResponse::from));
    }
}
