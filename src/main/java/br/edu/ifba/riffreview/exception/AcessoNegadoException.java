package br.edu.ifba.riffreview.exception;

/** Exceção para quando o usuário logado tenta mexer em algo que não é dele -> HTTP 403. */
public class AcessoNegadoException extends RuntimeException {
    public AcessoNegadoException(String message) {
        super(message);
    }
}
