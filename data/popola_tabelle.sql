-- Account dimostrativi: usare esclusivamente per il progetto didattico.
-- Le password sono memorizzate come hash BCrypt.
-- Password di tutti gli account demo: 12345678.
-- Non cancella dati esistenti: email gia' presenti causano un errore.
-- Date e timestamp in millisecondi Unix, compatibili con il driver SQLite JDBC.
BEGIN TRANSACTION;

INSERT INTO utenti (
    nome, cognome, data_nascita, sesso, email, password_hash,
    ruolo, stato, data_registrazione, archived, created_at
) VALUES
(
    'Marco', 'Bianchi', unixepoch('1985-03-12') * 1000, 'MASCHIO', 'admin@admin.it',
    '$2a$10$WKETVEShuCKQKJcGNd1FjOrXz/yLPW9iZkTbMzSNKhEjIRImRGcO2',
    'AMMINISTRATORE', 'ATTIVO', unixepoch('now') * 1000, 0, unixepoch('now') * 1000
),
(
    'Giulia', 'Verdi', unixepoch('1992-07-24') * 1000, 'FEMMINA', 'giulia.verdi@example.test',
    '$2a$10$WKETVEShuCKQKJcGNd1FjOrXz/yLPW9iZkTbMzSNKhEjIRImRGcO2',
    'ISTRUTTORE', 'ATTIVO', unixepoch('now') * 1000, 0, unixepoch('now') * 1000
),
(
    'Luca', 'Rossi', unixepoch('1998-11-05') * 1000, 'MASCHIO', 'luca.rossi@example.test',
    '$2a$10$WKETVEShuCKQKJcGNd1FjOrXz/yLPW9iZkTbMzSNKhEjIRImRGcO2',
    'CLIENTE', 'ATTIVO', unixepoch('now') * 1000, 0, unixepoch('now') * 1000
),
(
    'Sara', 'Neri', unixepoch('1995-02-18') * 1000, 'FEMMINA', 'sara.neri@example.test',
    '$2a$10$WKETVEShuCKQKJcGNd1FjOrXz/yLPW9iZkTbMzSNKhEjIRImRGcO2',
    'CLIENTE', 'SOSPESO', unixepoch('now') * 1000, 0, unixepoch('now') * 1000
),
(
    'Paolo', 'Galli', unixepoch('1989-06-09') * 1000, 'MASCHIO', 'paolo.galli@example.test',
    '$2a$10$WKETVEShuCKQKJcGNd1FjOrXz/yLPW9iZkTbMzSNKhEjIRImRGcO2',
    'CLIENTE', 'SCADUTO', unixepoch('now') * 1000, 0, unixepoch('now') * 1000
),
(
    'Elena', 'Costa', unixepoch('1997-09-21') * 1000, 'FEMMINA', 'elena.costa@example.test',
    '$2a$10$WKETVEShuCKQKJcGNd1FjOrXz/yLPW9iZkTbMzSNKhEjIRImRGcO2',
    'CLIENTE', 'IN_SCADENZA', unixepoch('now') * 1000, 0, unixepoch('now') * 1000
);

COMMIT;
