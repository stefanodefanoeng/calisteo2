package it.sdf.calisteo2.service.exception;

public class EmailGiaRegistrataException extends RuntimeException {

    public EmailGiaRegistrataException() {
        super("Esiste già un account associato a questa email.");
    }
}
