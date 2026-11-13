package it.sdf.calisteo2.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import it.sdf.calisteo2.dto.clienti.ClientiPageResponse;
import it.sdf.calisteo2.entity.enums.StatoCliente;
import it.sdf.calisteo2.service.ClientiService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/admin/clienti")
public class ClientiController {
    private final ClientiService service;

    public ClientiController(ClientiService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Elenco clienti paginato (solo amministratore)",
            description = "Ricerca parziale letterale per nome, cognome o email, filtro per stato e ordinamento per cognome, nome e id.")
    public ClientiPageResponse lista(
            @Parameter(description = "Pagina da zero") @RequestParam(defaultValue = "0") int pagina,
            @Parameter(description = "Elementi per pagina, da 1 a 100") @RequestParam(defaultValue = "10") int dimensione,
            @Parameter(description = "Testo di ricerca, al massimo 100 caratteri") @RequestParam(defaultValue = "") String ricerca,
            @Parameter(description = "Stato cliente facoltativo") @RequestParam(required = false) StatoCliente stato) {
        if (pagina < 0 || dimensione < 1 || dimensione > 100 || ricerca.length() > 100
                || (long) pagina * dimensione > Integer.MAX_VALUE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Parametri di ricerca o paginazione non validi.");
        }
        return service.cerca(pagina, dimensione, ricerca.strip(), stato);
    }
}
