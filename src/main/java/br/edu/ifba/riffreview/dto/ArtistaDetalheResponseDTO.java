package br.edu.ifba.riffreview.dto;

import java.util.List;

/**
 * DTO completo para a tela Perfil do Artista:
 * reúne visão geral, lista de álbuns, lista de músicas e avaliações relacionadas.
 */
public record ArtistaDetalheResponseDTO(
        ArtistaResponseDTO artista,
        List<ObraResponseDTO> albuns,
        List<ObraResponseDTO> musicas,
        List<AvaliacaoResponseDTO> avaliacoes) {
}
