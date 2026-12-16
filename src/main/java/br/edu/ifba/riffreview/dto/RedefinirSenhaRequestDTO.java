package br.edu.ifba.riffreview.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Nova senha depois do código de recuperação. Segue a mesma regra do cadastro (RNF08). */
public record RedefinirSenhaRequestDTO(
        @NotBlank(message = "Informe seu e-mail.")
        @Email(message = "Informe um e-mail válido.")
        String email,

        @NotBlank(message = "Confirme o código de novo.")
        String tokenRedefinicao,

        @NotBlank(message = "Crie a nova senha.")
        @Size(min = 8, max = 100, message = "A nova senha deve ter no mínimo 8 caracteres.")
        String novaSenha) {
}
