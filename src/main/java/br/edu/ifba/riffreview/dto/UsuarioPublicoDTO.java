package br.edu.ifba.riffreview.dto;

/**
 * Dados públicos de um usuário, que qualquer pessoa pode ver (perfil, busca e sugestões).
 * "nome" é o nome público: o nome de exibição ou, se a pessoa não escolheu um, o do cadastro.
 * Não inclui e-mail nem o nome do cadastro separado. Esses dados só saem em GET /api/usuarios/me.
 */
public record UsuarioPublicoDTO(
        Long id,
        String nome,
        String bio,
        String artistasFavoritos,
        String albunsFavoritos,
        String musicasFavoritas,
        String nomeUsuario,
        String fotoUrl,
        String generos) {
}
