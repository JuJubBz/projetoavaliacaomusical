package br.edu.ifba.riffreview.exception;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Formato padrão de resposta de erro da API RiffReview.
 * Facilita o tratamento uniforme de erros no front-end React.
 */
public record ApiError(
        LocalDateTime timestamp,
        int status,
        String error,
        String message,
        String path,
        List<String> errors) {
}
