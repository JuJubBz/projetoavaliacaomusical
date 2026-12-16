package br.edu.ifba.riffreview.exception;

/**
 * O servidor de e-mail (SMTP) recusou ou não respondeu -> HTTP 502.
 * Não é 503 de propósito: para o front, 503 significa "servidor fora" e ativa o modo de exemplo.
 */
public class EnvioEmailException extends RuntimeException {
    public EnvioEmailException(String message, Throwable causa) {
        super(message, causa);
    }
}
