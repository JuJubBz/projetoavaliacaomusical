package br.edu.ifba.riffreview.dto;

import java.util.List;

/**
 * DTO agregado para a barra de Busca no topo (GET /api/busca?q=...).
 * Retorna perfis pessoais, artistas e obras (álbuns/músicas) correspondentes.
 */
public record BuscaResponseDTO(
        List<UsuarioResponseDTO> usuarios,
        List<ArtistaResponseDTO> artistas,
        List<ObraResponseDTO> obras) {
}
