package it.sdf.calisteo2.persistence;

import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.sql.DataSource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

@Component
public class SqliteClienteStatusMigration implements ApplicationRunner {

    private static final Logger logger = LoggerFactory.getLogger(SqliteClienteStatusMigration.class);
    private static final Pattern USERS_TABLE = Pattern.compile(
            "(?i)^CREATE TABLE\\s+(?:IF NOT EXISTS\\s+)?[\"`\\[]?utenti[\"`\\]]?\\s*\\(");
    private static final Pattern STATUS_CHECK = Pattern.compile(
            "(?i)check\\s*\\(\\s*\\(\\s*stato\\s+in\\s*\\(\\s*'ATTIVO'\\s*,\\s*'IN_SCADENZA'\\s*,\\s*'SCADUTO'\\s*,\\s*'SOSPESO'\\s*\\)\\s*\\)\\s*\\)");
    private static final String UPDATED_STATUS_CHECK =
            "check ((stato in ('DA_ATTIVARE','ATTIVO','IN_SCADENZA','SCADUTO','SOSPESO')))";

    private final DataSource dataSource;

    public SqliteClienteStatusMigration(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @Override
    public void run(ApplicationArguments args) throws SQLException {
        try (Connection connection = dataSource.getConnection()) {
            migrate(connection);
        }
    }

    void migrate(Connection connection) throws SQLException {
        if (!connection.getMetaData().getDatabaseProductName().toLowerCase(Locale.ROOT).contains("sqlite")) {
            throw new IllegalStateException("La migrazione dello stato cliente richiede SQLite.");
        }

        String tableSql = readUsersTableSql(connection);
        if (tableSql.toUpperCase(Locale.ROOT).contains("'DA_ATTIVARE'")) {
            return;
        }

        Matcher tableMatcher = USERS_TABLE.matcher(tableSql);
        if (!tableMatcher.find()) {
            throw new IllegalStateException("Impossibile riconoscere lo schema della tabella utenti.");
        }
        String replacementSql = tableMatcher.replaceFirst("CREATE TABLE utenti_da_aggiornare (");

        Matcher statusMatcher = STATUS_CHECK.matcher(replacementSql);
        if (!statusMatcher.find()) {
            throw new IllegalStateException("Impossibile aggiornare il vincolo dello stato cliente.");
        }
        replacementSql = statusMatcher.replaceFirst(Matcher.quoteReplacement(UPDATED_STATUS_CHECK));

        boolean previousAutoCommit = connection.getAutoCommit();
        connection.setAutoCommit(false);
        try (Statement statement = connection.createStatement()) {
            statement.execute(replacementSql);
            statement.executeUpdate("INSERT INTO utenti_da_aggiornare SELECT * FROM utenti");
            statement.execute("DROP TABLE utenti");
            statement.execute("ALTER TABLE utenti_da_aggiornare RENAME TO utenti");
            connection.commit();
            logger.info("Aggiornato il vincolo SQLite dello stato cliente per consentire DA_ATTIVARE.");
        } catch (SQLException | RuntimeException exception) {
            connection.rollback();
            throw exception;
        } finally {
            connection.setAutoCommit(previousAutoCommit);
        }
    }

    private String readUsersTableSql(Connection connection) throws SQLException {
        try (Statement statement = connection.createStatement();
                ResultSet result = statement.executeQuery(
                        "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'utenti'")) {
            if (!result.next()) {
                throw new IllegalStateException("La tabella utenti non esiste nel database SQLite.");
            }
            return result.getString("sql");
        }
    }
}
