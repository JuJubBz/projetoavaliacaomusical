package br.edu.ifba.riffreview.dto;

import br.edu.ifba.riffreview.entity.TipoObra;

/**
 * DTO unificado que representa um item retornado pela API pública do Deezer
 * (Música, Álbum ou Artista) e usado para importação sob demanda no banco local.
 */
public record DeezerItemDTO(
        Long deezerId,
        String titulo,
        TipoObra tipo,
        String genero,
        Integer anoLancamento,
        String capaUrl,
        String trechoAudioUrl,
        Long deezerArtistaId,
        String artistaNome,
        String artistaFotoUrl) {
}
