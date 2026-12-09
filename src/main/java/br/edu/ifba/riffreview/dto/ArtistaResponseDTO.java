package br.edu.ifba.riffreview.dto;

/**
 * DTO resumido de Artista (usado em listagens e resultados de Busca).
 */
public record ArtistaResponseDTO(
        Long id,
        String nome,
        String genero,
        String biografia,
        String fotoUrl,
        Double notaMedia,
        Long totalAvaliacoes) {
}
