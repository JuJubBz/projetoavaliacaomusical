package br.edu.ifba.riffreview.dto;

import br.edu.ifba.riffreview.entity.TipoVoto;

/**
 * Placar de votos de uma avaliação e os votos de quem pediu (nulos para visitante
 * ou para quem ainda não votou naquele grupo).
 */
public record VotosResponseDTO(
        Long avaliacaoId,
        long util,
        long naoUtil,
        long concordo,
        long discordo,
        TipoVoto meuVotoUtilidade,
        TipoVoto meuVotoConcordancia) {
}
