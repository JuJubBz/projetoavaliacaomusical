package br.edu.ifba.riffreview.dto;

import java.time.LocalDateTime;

public record UsuarioResponseDTO(
        Long id,
        String nome,
        String email,
        String bio,
        String artistasFavoritos,
        String albunsFavoritos,
        String musicasFavoritas,
        LocalDateTime termosAceitosEm,
        String versaoTermosAceitos,
        String nomeExibicao,
        String nomeUsuario,
        String fotoUrl,
        String generos) {
}
