package it.sdf.calisteo2.repository;

import it.sdf.calisteo2.entity.Utente;
import it.sdf.calisteo2.entity.enums.Ruolo;
import it.sdf.calisteo2.entity.enums.StatoCliente;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UtenteRepository extends JpaRepository<Utente, Long> {

    Optional<Utente> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    @Query("""
            select u from Utente u
            where u.ruolo = :ruolo and (:stato is null or u.stato = :stato)
              and (cast(function('unicode_lower', u.nome) as string) like :ricerca escape '!'
                or cast(function('unicode_lower', u.cognome) as string) like :ricerca escape '!'
                or cast(function('unicode_lower', u.email) as string) like :ricerca escape '!')
            """)
    Page<Utente> cercaClienti(@Param("ruolo") Ruolo ruolo, @Param("stato") StatoCliente stato,
            @Param("ricerca") String ricerca, Pageable pageable);
}
