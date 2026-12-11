package br.edu.ifba.riffreview.dto;

import br.edu.ifba.riffreview.entity.TipoObra;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Permite cadastrar manualmente um album ou musica que nao esteja no Deezer (RF16).
 */
public record ObraManualRequestDTO(
        @NotBlank(message = "Informe o título do álbum ou música.")
        @Size(max = 200)
        String titulo,

        @NotNull(message = "Informe o tipo da obra (ALBUM ou MUSICA).")
        TipoObra tipo,

        @NotBlank(message = "Informe o nome do artista ou banda.")
        @Size(max = 150)
        String artistaNome,

        @Size(max = 80)
        String genero,

        Integer anoLancamento,

        @Size(max = 500)
        String capaUrl) {
}
