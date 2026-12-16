package br.edu.ifba.riffreview.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

/**
 * RF07 · Primeiro passo da troca de e-mail: a senha atual confirma que é a própria pessoa e
 * o código vai para o novo endereço (só depois de confirmado o e-mail muda).
 */
public record AlterarEmailRequestDTO(
        @NotBlank(message = "Informe o novo e-mail.")
        @Email(message = "Informe um e-mail válido.")
        String novoEmail,

        @NotBlank(message = "Digite sua senha atual.")
        String senhaAtual) {
}
