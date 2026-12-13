package br.edu.ifba.riffreview.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Novo comentário. respostaA = id do comentário respondido (opcional). */
public record ComentarioRequestDTO(
        @NotBlank(message = "Escreva o comentário.")
        @Size(max = 500, message = "O comentário deve ter no máximo 500 caracteres.")
        String texto,

        Long respostaA) {
}
