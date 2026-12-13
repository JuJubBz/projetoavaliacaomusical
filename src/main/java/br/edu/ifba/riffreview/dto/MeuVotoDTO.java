package br.edu.ifba.riffreview.dto;

import br.edu.ifba.riffreview.entity.TipoVoto;

/** Um voto do usuário logado, para o front marcar os botões ao carregar o feed. */
public record MeuVotoDTO(Long avaliacaoId, TipoVoto tipo) {
}
