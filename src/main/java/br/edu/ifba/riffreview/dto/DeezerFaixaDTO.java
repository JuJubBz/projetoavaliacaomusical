package br.edu.ifba.riffreview.dto;

/**
 * Representa uma faixa individual de um álbum consultado no Deezer (RF30).
 */
public record DeezerFaixaDTO(
        Long deezerId,
        Integer numero,
        String titulo,
        Integer duracaoSegundos,
        String trechoAudioUrl) {
}
