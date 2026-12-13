package br.edu.ifba.riffreview.dto;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Comentário com o autor (nome público, @ e foto), curtidas e as respostas.
 * curtidoPorMim é falso para visitante.
 */
public record ComentarioResponseDTO(
        Long id,
        Long avaliacaoId,
        Long respostaA,
        Long autorId,
        String autorNome,
        String autorUsername,
        String autorFoto,
        String texto,
        long curtidas,
        boolean curtidoPorMim,
        LocalDateTime criadoEm,
        boolean editado,
        List<ComentarioResponseDTO> respostas) {
}
