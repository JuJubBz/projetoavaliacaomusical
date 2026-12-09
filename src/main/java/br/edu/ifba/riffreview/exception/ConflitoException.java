package br.edu.ifba.riffreview.exception;

/** Exceção para conflitos de dados únicos (ex.: e-mail já cadastrado) -> HTTP 409. */
public class ConflitoException extends RuntimeException {
    public ConflitoException(String message) {
        super(message);
    }
}
