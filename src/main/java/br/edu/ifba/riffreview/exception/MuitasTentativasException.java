package br.edu.ifba.riffreview.exception;

/** Pediu códigos demais ou errou o código vezes demais -> HTTP 429. */
public class MuitasTentativasException extends RuntimeException {
    public MuitasTentativasException(String message) {
        super(message);
    }
}
