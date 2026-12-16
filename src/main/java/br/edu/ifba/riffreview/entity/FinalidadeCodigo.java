package br.edu.ifba.riffreview.entity;

/**
 * Para que um código enviado por e-mail serve. O código de um tipo não vale para o outro:
 * a finalidade entra no hash e na busca.
 */
public enum FinalidadeCodigo {
    CADASTRO,
    RECUPERACAO_SENHA,
    /** Confirma o novo endereço antes de trocar o e-mail da conta (Gerenciar conta). */
    TROCA_EMAIL
}
