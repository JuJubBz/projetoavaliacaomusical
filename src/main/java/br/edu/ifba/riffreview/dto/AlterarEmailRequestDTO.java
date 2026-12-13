package br.edu.ifba.riffreview.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

/** RF07 · Trocar o e-mail. Pede a senha atual para confirmar que é a própria pessoa. */
public record AlterarEmailRequestDTO(
        @NotBlank(message = "Informe o novo e-mail.")
        @Email(message = "Informe um e-mail válido.")
        String novoEmail,

        @NotBlank(message = "Digite sua senha atual.")
        String senhaAtual) {
}
