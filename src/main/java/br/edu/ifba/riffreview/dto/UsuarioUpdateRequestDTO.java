package br.edu.ifba.riffreview.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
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
        String nomeExibicao,

        // Os três abaixo: null = não mexe no que já está salvo
        @Pattern(regexp = "^[a-z0-9_.]{3,20}$", message = "O nome de usuário deve ter de 3 a 20 letras minúsculas, números, ponto ou _.")
        String nomeUsuario,

        @Size(max = 300000, message = "A foto é grande demais.")
        String fotoUrl,

        @Size(max = 300, message = "Gêneros demais.")
        String generos) {
}
