package it.sdf.calisteo2.dto.clienti;

import java.util.List;
import org.springframework.data.domain.Page;

public record ClientiPageResponse(List<ClienteResponse> clienti, int pagina, int dimensione,
        long totaleElementi, int totalePagine) {
    public static ClientiPageResponse from(Page<ClienteResponse> page) {
        return new ClientiPageResponse(page.getContent(), page.getNumber(), page.getSize(),
                page.getTotalElements(), page.getTotalPages());
    }
}
