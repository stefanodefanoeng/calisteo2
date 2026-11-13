package it.sdf.calisteo2.persistence;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.Statement;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

class SqliteClienteStatusMigrationTests {

    @TempDir
    Path tempDir;

    @Test
    void addsPendingActivationToExistingConstraintAndPreservesUsers() throws Exception {
        String url = "jdbc:sqlite:" + tempDir.resolve("existing.db");
        try (Connection connection = DriverManager.getConnection(url);
                Statement statement = connection.createStatement()) {
            statement.execute("""
                    CREATE TABLE utenti (
                        id integer primary key,
                        archived boolean,
                        archived_at timestamp,
                        archived_by bigint,
                        created_at timestamp,
                        created_by bigint,
                        updated_at timestamp,
                        updated_by bigint,
                        cognome varchar(255) not null,
                        data_nascita date not null,
                        data_registrazione timestamp not null,
                        email varchar(255) not null unique,
                        nome varchar(255) not null,
                        password_hash varchar(255) not null,
                        ruolo varchar(255) not null check ((ruolo in ('CLIENTE','ISTRUTTORE','AMMINISTRATORE'))),
                        sesso varchar(255) not null check ((sesso in ('MASCHIO','FEMMINA','ALTRO'))),
                        stato varchar(255) not null check ((stato in ('ATTIVO','IN_SCADENZA','SCADUTO','SOSPESO')))
                    )
                    """);
            statement.executeUpdate("""
                    INSERT INTO utenti (id, cognome, data_nascita, data_registrazione, email, nome,
                                        password_hash, ruolo, sesso, stato)
                    VALUES (1, 'Rossi', '2000-01-01', '2026-01-01 00:00:00', 'existing@example.test',
                            'Ada', 'hash', 'CLIENTE', 'FEMMINA', 'ATTIVO')
                    """);

            var migration = new SqliteClienteStatusMigration(new DriverManagerDataSource(url));
            migration.migrate(connection);
            migration.migrate(connection);

            try (ResultSet existing = statement.executeQuery(
                    "SELECT nome, stato FROM utenti WHERE email = 'existing@example.test'")) {
                assertThat(existing.next()).isTrue();
                assertThat(existing.getString("nome")).isEqualTo("Ada");
                assertThat(existing.getString("stato")).isEqualTo("ATTIVO");
            }
            statement.executeUpdate("""
                    INSERT INTO utenti (id, cognome, data_nascita, data_registrazione, email, nome,
                                        password_hash, ruolo, sesso, stato)
                    VALUES (2, 'Pazzo', '2000-11-12', '2026-11-12 00:00:00', 'new@example.test',
                            'Pippo', 'hash', 'CLIENTE', 'MASCHIO', 'DA_ATTIVARE')
                    """);
            try (ResultSet pending = statement.executeQuery(
                    "SELECT stato FROM utenti WHERE email = 'new@example.test'")) {
                assertThat(pending.next()).isTrue();
                assertThat(pending.getString("stato")).isEqualTo("DA_ATTIVARE");
            }
        }
    }
}
