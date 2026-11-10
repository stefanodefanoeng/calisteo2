-- Cancella tutti i dati dalle tabelle attualmente presenti in calisteo2.db.
-- Operazione distruttiva: eseguire un backup prima di procedere.
BEGIN TRANSACTION;

DELETE FROM utenti;

COMMIT;
