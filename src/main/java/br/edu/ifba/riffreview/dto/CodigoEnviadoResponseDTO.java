package br.edu.ifba.riffreview.dto;

/** Resposta ao pedir um código. Nunca traz o código. */
public record CodigoEnviadoResponseDTO(
        String mensagem,
        int reenvioEmSegundos,
        int expiraEmMinutos) {
}
