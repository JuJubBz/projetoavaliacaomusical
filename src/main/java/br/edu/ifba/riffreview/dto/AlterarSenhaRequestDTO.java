package br.edu.ifba.riffreview.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** RF07 · Trocar a senha. A nova segue a mesma regra do cadastro (RNF08). */
public record AlterarSenhaRequestDTO(
        @NotBlank(message = "Digite sua senha atual.")
        String senhaAtual,

        @NotBlank(message = "Crie a nova senha.")
        @Size(min = 8, max = 100, message = "A nova senha deve ter no mínimo 8 caracteres.")
        String novaSenha) {
}
