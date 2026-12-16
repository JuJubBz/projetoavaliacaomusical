package br.edu.ifba.riffreview.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/** Código de recuperação de senha digitado na tela de verificação. */
public record VerificarCodigoRequestDTO(
        @NotBlank(message = "Informe seu e-mail.")
        @Email(message = "Informe um e-mail válido.")
        String email,

        @NotBlank(message = "Digite o código.")
        @Pattern(regexp = "\\d{4}", message = "O código tem 4 números.")
        String codigo) {
}
