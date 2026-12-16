package br.edu.ifba.riffreview.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Código de 4 dígitos enviado por e-mail, para confirmar o cadastro ou recuperar a senha.
 * O código em si nunca é salvo: fica só o HMAC-SHA256 dele (ver CodigoVerificacaoService).
 *
 * Um código deixa de valer quando é usado, quando expira (10 minutos), depois de 5 tentativas
 * erradas ou quando a pessoa pede um novo para o mesmo e-mail e a mesma finalidade.
 *
 * Na recuperação de senha, o código certo gera um token de uso único (também guardado só
 * como hash), que libera a tela de nova senha por 15 minutos.
 */
@Entity
@Table(name = "codigos_verificacao",
        indexes = {
                @Index(name = "idx_codigo_email_finalidade", columnList = "email, finalidade, criado_em"),
                @Index(name = "idx_codigo_token", columnList = "token_hash")
        })
@Getter
@Setter
@NoArgsConstructor
public class CodigoVerificacao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Sempre em minúsculas e sem espaços. */
    @Column(nullable = false, length = 255)
    private String email;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private FinalidadeCodigo finalidade;

    @Column(name = "codigo_hash", nullable = false, length = 64)
    private String codigoHash;

    @Column(nullable = false)
    private int tentativas;

    @Column(name = "criado_em", nullable = false)
    private LocalDateTime criadoEm;

    @Column(name = "expira_em", nullable = false)
    private LocalDateTime expiraEm;

    @Column(name = "usado_em")
    private LocalDateTime usadoEm;

    /** Substituído por um código novo, errado 5 vezes ou com envio que falhou. */
    @Column(name = "invalidado_em")
    private LocalDateTime invalidadoEm;

    @Column(name = "token_hash", length = 64)
    private String tokenHash;

    @Column(name = "token_expira_em")
    private LocalDateTime tokenExpiraEm;

    @Column(name = "token_usado_em")
    private LocalDateTime tokenUsadoEm;
}
