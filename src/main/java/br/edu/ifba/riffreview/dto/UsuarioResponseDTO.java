package br.edu.ifba.riffreview.dto;

/**
 * DTO de saída do usuário/perfil pessoal.
 */
public record UsuarioResponseDTO(
        Long id,
        String nome,
        String email,
        String bio,
        String artistasFavoritos,
        String albunsFavoritos,
        String musicasFavoritas) {
}
