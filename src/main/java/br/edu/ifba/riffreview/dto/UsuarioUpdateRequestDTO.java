package br.edu.ifba.riffreview.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UsuarioUpdateRequestDTO(
        @NotNull(message = "ID do usuário é obrigatório.")
        Long id,

        @NotBlank(message = "O nome não pode ficar em branco.")
        String nome,

        String email,
        String bio,
        String artistasFavoritos,
        String albunsFavoritos,
        String musicasFavoritas,

        @Size(max = 60, message = "O nome público deve ter no máximo 60 caracteres.")
        String nomeExibicao) {
}
