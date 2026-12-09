package br.edu.ifba.riffreview.exception;

/** Exceção para recursos não encontrados no banco (ex.: usuário, obra ou avaliação) -> HTTP 404. */
public class RecursoNaoEncontradoException extends RuntimeException {
    public RecursoNaoEncontradoException(String message) {
        super(message);
    }
}
