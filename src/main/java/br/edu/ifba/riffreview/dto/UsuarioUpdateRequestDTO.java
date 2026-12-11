package br.edu.ifba.riffreview.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record UsuarioUpdateRequestDTO(
        @NotNull(message = "ID do usuário é obrigatório.")
        Long id,

        @NotBlank(message = "O nome não pode ficar em branco.")
        String nome,

        String email,
        String bio,
        String artistasFavoritos,
        String albunsFavoritos,
        String musicasFavoritas) {
}
