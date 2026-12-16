package br.edu.ifba.riffreview.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Edição do perfil (PUT /api/usuarios). Nome do cadastro e e-mail não entram aqui:
 * cada um tem a sua rota com confirmação (PUT /api/usuarios/me/nome com a senha e
 * POST /api/usuarios/me/email/codigo + /confirmar com código no novo endereço).
 * Se uma requisição mandar "nome" ou "email" mesmo assim, eles são ignorados.
 */
public record UsuarioUpdateRequestDTO(
        @NotNull(message = "ID do usuário é obrigatório.")
        Long id,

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
