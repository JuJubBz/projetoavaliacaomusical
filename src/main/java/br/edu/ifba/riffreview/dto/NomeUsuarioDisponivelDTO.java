package br.edu.ifba.riffreview.dto;

/** Resposta de GET /api/usuarios/nome-usuario/disponivel?valor=... */
public record NomeUsuarioDisponivelDTO(String nomeUsuario, boolean disponivel) {
}
