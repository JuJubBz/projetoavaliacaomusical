package br.edu.ifba.riffreview.exception;

/** Código incorreto, expirado ou já usado -> HTTP 400. */
public class CodigoVerificacaoException extends RegraNegocioException {
    public CodigoVerificacaoException(String message) {
        super(message);
    }
}
