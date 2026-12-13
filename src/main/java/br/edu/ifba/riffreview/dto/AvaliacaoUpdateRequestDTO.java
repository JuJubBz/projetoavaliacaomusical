package br.edu.ifba.riffreview.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/**
 * DTO de entrada para editar uma avaliação existente (PUT /api/avaliacoes).
 */
public record AvaliacaoUpdateRequestDTO(

        @NotNull(message = "O id da avaliação é obrigatório")
        @Positive(message = "O id deve ser positivo")
        Long id,

        @NotNull(message = "A nota é obrigatória")
        @Min(value = 1, message = "A nota mínima é 1 estrela")
        @Max(value = 5, message = "A nota máxima é 5 estrelas")
        Integer nota,

        @NotBlank(message = "O texto da avaliação é obrigatório")
        @Size(min = 5, max = 1500, message = "A avaliação deve ter entre 5 e 1500 caracteres")
        String texto,

        // Caminho devolvido pelo POST /api/imagens. Na edição: null mantém, "" tira a imagem
        @Size(max = 300, message = "Endereço de imagem longo demais")
        String imagemUrl) {
}
