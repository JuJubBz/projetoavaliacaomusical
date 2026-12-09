package br.edu.ifba.riffreview.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

/**
 * DTO de entrada para o Popup de Login simplificado.
 * TODO: Quando adicionar autenticação real (JWT/Spring Security), incluir campo de senha aqui.
 */
public record LoginRequestDTO(
        @NotBlank(message = "O e-mail é obrigatório")
        @Email(message = "E-mail inválido")
        String email) {
}
