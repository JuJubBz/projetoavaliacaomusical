package br.edu.ifba.riffreview.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Troca do nome do cadastro. Pede a senha atual para confirmar que é a própria pessoa. */
public record AlterarNomeRequestDTO(
        @NotBlank(message = "Digite o nome.")
        @Size(min = 2, max = 120, message = "O nome deve ter de 2 a 120 caracteres.")
        String novoNome,

        @NotBlank(message = "Digite sua senha atual.")
        String senhaAtual) {
}
