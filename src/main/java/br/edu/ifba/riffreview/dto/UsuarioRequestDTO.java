package br.edu.ifba.riffreview.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UsuarioRequestDTO(
        @NotBlank(message = "Informe seu nome.")
        @Size(min = 2, max = 120, message = "O nome deve ter entre 2 e 120 caracteres.")
        String nome,

        @NotBlank(message = "Informe seu e-mail.")
        @Email(message = "Informe um e-mail válido.")
        String email,

        @NotBlank(message = "Crie uma senha.")
        @Size(min = 8, max = 100, message = "A senha deve ter no mínimo 8 caracteres.")
        String senha,

        @NotNull(message = "É obrigatório aceitar os Termos de Uso e a Política de Privacidade.")
        Boolean aceitarTermos,

        /** Código de 4 dígitos enviado para o e-mail (POST /api/auth/cadastro/codigo). */
        @NotBlank(message = "Confirme seu e-mail com o código que enviamos.")
        @Pattern(regexp = "\\d{4}", message = "O código tem 4 números.")
        String codigoVerificacao,


        String bio,
        String artistasFavoritos,
        String albunsFavoritos,
        String musicasFavoritas) {
}
