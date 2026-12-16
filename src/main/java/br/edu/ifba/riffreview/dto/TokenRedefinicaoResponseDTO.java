package br.edu.ifba.riffreview.dto;

/** Código certo na recuperação: o token libera a troca de senha uma única vez. */
public record TokenRedefinicaoResponseDTO(
        String tokenRedefinicao,
        int expiraEmMinutos) {
}
