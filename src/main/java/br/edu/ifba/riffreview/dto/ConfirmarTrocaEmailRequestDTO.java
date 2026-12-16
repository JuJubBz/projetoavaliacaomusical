package br.edu.ifba.riffreview.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/** Segundo passo da troca de e-mail: o código que chegou no novo endereço. */
public record ConfirmarTrocaEmailRequestDTO(
        @NotBlank(message = "Informe o novo e-mail.")
        @Email(message = "Informe um e-mail válido.")
        String novoEmail,

        @NotBlank(message = "Digite o código.")
        @Pattern(regexp = "\\d{4}", message = "O código tem 4 números.")
        String codigo) {
}
