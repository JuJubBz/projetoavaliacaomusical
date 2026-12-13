package br.edu.ifba.riffreview.dto;

import br.edu.ifba.riffreview.entity.TipoVoto;
import jakarta.validation.constraints.NotNull;

/** Corpo do PUT /api/avaliacoes/{id}/voto: { "tipo": "UTIL" }. */
public record VotoRequestDTO(
        @NotNull(message = "Informe o voto: UTIL, NAO_UTIL, CONCORDO ou DISCORDO.")
        TipoVoto tipo) {
}
