package br.edu.ifba.riffreview.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * DTO de entrada para cadastro de usuário (POST /api/usuarios).
 * Sem id, pois é gerado automaticamente pelo banco.
 */
public record UsuarioRequestDTO(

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
