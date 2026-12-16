package br.edu.ifba.riffreview.dto;

import java.util.List;
import java.util.Map;

/**
 * DTO completo para a tela de Álbum ou Música (RF30):
 * reúne dados da obra, distribuição das notas (1 a 5 estrelas),
 * lista de faixas (quando for álbum) e uma página de avaliações ordenadas.
 */
public record ObraDetalheResponseDTO(
        ObraResponseDTO obra,
        Map<Integer, Long> distribuicaoNotas,
        List<DeezerFaixaDTO> faixas,
        List<AvaliacaoResponseDTO> avaliacoes,
        int paginaAvaliacoes,
        int totalPaginasAvaliacoes,
        boolean temProximaAvaliacao) {
}
