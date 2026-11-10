package it.sdf.calisteo2.controller;

import it.sdf.calisteo2.service.exception.AccountStatoNonAbilitatoException;
import it.sdf.calisteo2.service.exception.EmailGiaRegistrataException;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class ApiExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ProblemDetail> handleValidation(MethodArgumentNotValidException exception) {
        Map<String, String> errors = exception.getBindingResult().getFieldErrors().stream()
                .collect(Collectors.toMap(
                        FieldError::getField,
                        error -> error.getDefaultMessage() == null ? "Valore non valido." : error.getDefaultMessage(),
                        (first, ignored) -> first));
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "I dati inviati non sono validi.");
        problem.setTitle("Richiesta non valida");
        problem.setProperty("errors", errors);
        return ResponseEntity.badRequest().body(problem);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ProblemDetail> handleUnreadableRequest() {
        return problem(HttpStatus.BAD_REQUEST, "Richiesta non valida", "Controlla il formato dei dati e i valori degli enum.");
    }

    @ExceptionHandler(EmailGiaRegistrataException.class)
    public ResponseEntity<ProblemDetail> handleEmailGiaRegistrata(EmailGiaRegistrataException exception) {
        return problem(HttpStatus.CONFLICT, "Email già registrata", exception.getMessage());
    }

    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<ProblemDetail> handleCredenzialiNonValide() {
        return problem(HttpStatus.UNAUTHORIZED, "Autenticazione non riuscita", "Email o password non valide.");
    }

    @ExceptionHandler(AccountStatoNonAbilitatoException.class)
    public ResponseEntity<ProblemDetail> handleAccountNonAbilitato(AccountStatoNonAbilitatoException exception) {
        return problem(HttpStatus.FORBIDDEN, "Account non abilitato", exception.getMessage());
    }

    private ResponseEntity<ProblemDetail> problem(HttpStatus status, String title, String detail) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
        problem.setTitle(title);
        return ResponseEntity.status(status).body(problem);
    }
}
