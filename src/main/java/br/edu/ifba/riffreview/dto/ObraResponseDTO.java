package br.edu.ifba.riffreview.dto;

import br.edu.ifba.riffreview.entity.TipoObra;

/**
 * DTO de saída de Obra (Música, Álbum ou Artista avaliável),
 * incluindo nota média calculada e URL de áudio para o player do card aberto.
 */
public record ObraResponseDTO(
        Long id,
        String titulo,
        TipoObra tipo,
        String genero,
        Integer anoLancamento,
        String capaUrl,
        String trechoAudioUrl,
        Long artistaId,
        String artistaNome,
        Double notaMedia,
        Long totalAvaliacoes) {
}
