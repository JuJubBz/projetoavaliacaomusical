package br.edu.ifba.riffreview.dto;

import jakarta.validation.constraints.NotBlank;

/** RF07 · Excluir a conta. A senha confirma que a pessoa quer mesmo apagar tudo. */
public record ExcluirContaRequestDTO(
        @NotBlank(message = "Digite sua senha para confirmar.")
        String senha) {
}
