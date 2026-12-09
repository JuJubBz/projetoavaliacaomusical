package br.edu.ifba.riffreview.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/**
 * DTO de entrada para publicar uma nova avaliação (POST /api/avaliacoes).
 * Usado pela tela "Criar avaliação".
 */
public record AvaliacaoRequestDTO(

        @NotNull(message = "O autor é obrigatório")
        @Positive(message = "Id de autor inválido")
        Long autorId,

        @NotNull(message = "A obra é obrigatória")
        @Positive(message = "Id de obra inválido")
        Long obraId,

        @NotNull(message = "A nota é obrigatória")
        @Min(value = 1, message = "A nota mínima é 1 estrela")
        @Max(value = 5, message = "A nota máxima é 5 estrelas")
        Integer nota,

        @NotBlank(message = "O texto da avaliação é obrigatório")
        @Size(min = 5, max = 1500, message = "A avaliação deve ter entre 5 e 1500 caracteres")
        String texto) {
}
