package br.edu.ifba.riffreview.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/**
 * DTO de entrada para atualização do Perfil pessoal (PUT /api/usuarios).
 */
public record UsuarioUpdateRequestDTO(

        @NotNull(message = "O id é obrigatório")
        @Positive(message = "O id deve ser um número positivo")
        Long id,

        @NotBlank(message = "O nome é obrigatório")
        @Size(min = 2, max = 120, message = "O nome deve ter entre 2 e 120 caracteres")
        String nome,

        @NotBlank(message = "O e-mail é obrigatório")
        @Email(message = "E-mail inválido")
        @Size(max = 150, message = "O e-mail deve ter no máximo 150 caracteres")
        String email,

        @Size(max = 400, message = "A bio deve ter no máximo 400 caracteres")
        String bio,

        @Size(max = 300, message = "Artistas favoritos deve ter no máximo 300 caracteres")
        String artistasFavoritos,

        @Size(max = 300, message = "Álbuns favoritos deve ter no máximo 300 caracteres")
        String albunsFavoritos,

        @Size(max = 300, message = "Músicas favoritas deve ter no máximo 300 caracteres")
        String musicasFavoritas) {
}
