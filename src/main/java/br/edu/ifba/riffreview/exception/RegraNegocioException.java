package br.edu.ifba.riffreview.exception;

/** Exceção para violações de regra de negócio -> HTTP 400. */
public class RegraNegocioException extends RuntimeException {
    public RegraNegocioException(String message) {
        super(message);
    }
}
