package br.edu.ifba.riffreview.dto;

/**
 * Resposta do login (POST /api/usuarios/login).
 * O front guarda o token e o envia em "Authorization: Bearer <token>" nas rotas que gravam dados.
 */
public record LoginResponseDTO(
        String token,
        String tipo,
        long expiraEmSegundos,
        UsuarioResponseDTO usuario) {
}
