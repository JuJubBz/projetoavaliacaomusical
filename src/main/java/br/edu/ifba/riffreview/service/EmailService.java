package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.entity.FinalidadeCodigo;
import br.edu.ifba.riffreview.exception.EnvioEmailException;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.io.UnsupportedEncodingException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

/**
 * Envia os códigos por e-mail pelo SMTP configurado (Gmail: reviewriff@gmail.com).
 * A senha do SMTP vem da variável MAIL_PASSWORD (senha de app do Google), nunca do código.
 * O código nunca vai para o log.
 */
@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final JavaMailSender mailSender;
    private final CodigoVerificacaoIService codigoService;
    private final String remetente;
    private final String nomeRemetente;
    private final String brevoApiKey;
    private final RestClient brevoClient;

    public EmailService(JavaMailSender mailSender,
                        CodigoVerificacaoIService codigoService,
                        String remetente,
                        String nomeRemetente) {
        this(mailSender, codigoService, remetente, nomeRemetente, "");
    }

    @Autowired
    public EmailService(JavaMailSender mailSender,
                        CodigoVerificacaoIService codigoService,
                        @Value("${riffreview.email.remetente:reviewriff@gmail.com}") String remetente,
                        @Value("${riffreview.email.nome-remetente:RiffReview}") String nomeRemetente,
                        @Value("${riffreview.email.brevo-api-key:}") String brevoApiKey) {
        this.mailSender = mailSender;
        this.codigoService = codigoService;
        this.remetente = remetente;
        this.nomeRemetente = nomeRemetente;
        this.brevoApiKey = brevoApiKey == null ? "" : brevoApiKey.trim();
        this.brevoClient = RestClient.create("https://api.brevo.com");
    }

    /** Envia via Brevo (HTTPS, se BREVO_API_KEY estiver configurada) ou via SMTP local. */
    public void enviarCodigo(String destinatario, FinalidadeCodigo finalidade, String codigo) {
        if (!brevoApiKey.isEmpty()) {
            enviarViaBrevo(destinatario, finalidade, codigo);
            return;
        }
        try {
            MimeMessage mensagem = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mensagem, true, StandardCharsets.UTF_8.name());
            helper.setFrom(remetente, nomeRemetente);
            helper.setTo(destinatario);
            helper.setSubject(assunto(finalidade, codigo));
            helper.setText(textoSimples(finalidade, codigo), html(finalidade, codigo));
            mailSender.send(mensagem);
        } catch (MailException | MessagingException | UnsupportedEncodingException ex) {
            // Só o tipo do erro: o endereço e o código ficam fora do log
            log.warn("Falha ao enviar e-mail de {}: {}", finalidade, ex.getClass().getSimpleName());
            throw new EnvioEmailException("Não conseguimos enviar o e-mail agora. Tente de novo em alguns minutos.", ex);
        }
    }

    private void enviarViaBrevo(String destinatario, FinalidadeCodigo finalidade, String codigo) {
        try {
            Map<String, Object> corpo = Map.of(
                    "sender", Map.of("name", nomeRemetente, "email", remetente),
                    "to", List.of(Map.of("email", destinatario)),
                    "subject", assunto(finalidade, codigo),
                    "htmlContent", html(finalidade, codigo),
                    "textContent", textoSimples(finalidade, codigo));

            brevoClient.post()
                    .uri("/v3/smtp/email")
                    .header("api-key", brevoApiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(corpo)
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientException ex) {
            log.warn("Falha ao enviar e-mail via Brevo ({}): {}", finalidade, ex.getClass().getSimpleName());
            throw new EnvioEmailException("Não conseguimos enviar o e-mail agora. Tente de novo em alguns minutos.", ex);
        }
    }

    /**
     * Recuperação de senha: envia em segundo plano, para a resposta da API não demorar mais
     * quando o e-mail tem conta. Se falhar, descarta o código para a pessoa poder pedir outro.
     */
    @Async
    public void enviarCodigoEmSegundoPlano(String destinatario, FinalidadeCodigo finalidade, String codigo, Long codigoId) {
        try {
            enviarCodigo(destinatario, finalidade, codigo);
        } catch (EnvioEmailException ex) {
            codigoService.descartar(codigoId);
        }
    }

    private static String assunto(FinalidadeCodigo finalidade, String codigo) {
        return switch (finalidade) {
            case CADASTRO -> codigo + " é o seu código para confirmar o e-mail no RiffReview";
            case RECUPERACAO_SENHA -> codigo + " é o seu código para redefinir a senha do RiffReview";
            case TROCA_EMAIL -> codigo + " é o seu código para confirmar o novo e-mail no RiffReview";
        };
    }

    private static String titulo(FinalidadeCodigo finalidade) {
        return switch (finalidade) {
            case CADASTRO -> "Confirme seu e-mail";
            case RECUPERACAO_SENHA -> "Redefinir sua senha";
            case TROCA_EMAIL -> "Confirme o novo e-mail";
        };
    }

    private static String explicacao(FinalidadeCodigo finalidade) {
        return switch (finalidade) {
            case CADASTRO -> "Use o código abaixo para confirmar seu e-mail e terminar de criar sua conta no RiffReview.";
            case RECUPERACAO_SENHA -> "Recebemos um pedido para redefinir a senha da sua conta no RiffReview. Use o código abaixo para criar uma nova senha.";
            case TROCA_EMAIL -> "Recebemos um pedido para usar este endereço na sua conta do RiffReview. Use o código abaixo para confirmar a troca.";
        };
    }

    private static String rodape(FinalidadeCodigo finalidade) {
        return switch (finalidade) {
            case CADASTRO -> "Se você não tentou criar uma conta no RiffReview, ignore este e-mail.";
            case RECUPERACAO_SENHA -> "Se você não pediu para trocar a senha, ignore este e-mail. Sua senha atual continua valendo.";
            case TROCA_EMAIL -> "Se você não pediu essa troca, ignore este e-mail. Nada muda sem o código.";
        };
    }

    static String textoSimples(FinalidadeCodigo finalidade, String codigo) {
        return "RiffReview\n\n"
                + explicacao(finalidade) + "\n\n"
                + "Código: " + codigo + "\n\n"
                + "O código expira em " + CodigoVerificacaoService.VALIDADE_MINUTOS + " minutos e só pode ser usado uma vez.\n"
                + "Não compartilhe este código com ninguém. A equipe do RiffReview nunca pede o seu código.\n\n"
                + rodape(finalidade) + "\n";
    }

    /** HTML com estilos inline e tabelas, que é o que os leitores de e-mail aceitam. */
    static String html(FinalidadeCodigo finalidade, String codigo) {
        String titulo = titulo(finalidade);
        StringBuilder digitos = new StringBuilder();
        for (char digito : codigo.toCharArray()) {
            digitos.append("<td style=\"padding:0 4px;\"><div style=\"width:52px;height:60px;line-height:60px;"
                    + "border:1px solid #bbf7d0;border-radius:10px;background:#f0fdf4;color:#14532d;"
                    + "font-size:30px;font-weight:700;text-align:center;font-family:Arial,Helvetica,sans-serif;\">")
                    .append(digito)
                    .append("</div></td>");
        }
        return """
                <!DOCTYPE html>
                <html lang="pt-BR">
                <head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>%s</title></head>
                <body style="margin:0;padding:0;background:#f4f4f2;font-family:Arial,Helvetica,sans-serif;color:#1c1917;">
                  <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background:#f4f4f2;padding:32px 12px;">
                    <tr><td align="center">
                      <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:16px;border:1px solid #e7e5e4;">
                        <tr><td style="padding:28px 32px 8px 32px;">
                          <table role="presentation" cellpadding="0" cellspacing="0"><tr>
                            <td style="width:32px;height:32px;background:#15803d;border-radius:8px;"></td>
                            <td style="padding-left:10px;font-size:20px;font-weight:700;color:#1c1917;">RiffReview</td>
                          </tr></table>
                        </td></tr>
                        <tr><td style="padding:16px 32px 0 32px;">
                          <h1 style="margin:0 0 8px 0;font-size:22px;color:#1c1917;">%s</h1>
                          <p style="margin:0;font-size:15px;line-height:22px;color:#44403c;">%s</p>
                        </td></tr>
                        <tr><td align="center" style="padding:24px 32px;">
                          <table role="presentation" cellpadding="0" cellspacing="0"><tr>%s</tr></table>
                        </td></tr>
                        <tr><td style="padding:0 32px;">
                          <p style="margin:0 0 12px 0;font-size:14px;line-height:20px;color:#44403c;">
                            O código <strong>expira em %d minutos</strong> e só pode ser usado uma vez.
                          </p>
                          <p style="margin:0;padding:12px 14px;font-size:14px;line-height:20px;color:#7c2d12;background:#fff7ed;border-radius:10px;">
                            <strong>Não compartilhe este código com ninguém.</strong> A equipe do RiffReview nunca pede o seu código.
                          </p>
                        </td></tr>
                        <tr><td style="padding:24px 32px 28px 32px;">
                          <p style="margin:0;font-size:13px;line-height:19px;color:#78716c;">%s</p>
                        </td></tr>
                      </table>
                      <p style="margin:16px 0 0 0;font-size:12px;color:#a8a29e;">E-mail automático do RiffReview. Não é preciso responder.</p>
                    </td></tr>
                  </table>
                </body>
                </html>
                """.formatted(titulo, titulo, explicacao(finalidade), digitos, CodigoVerificacaoService.VALIDADE_MINUTOS, rodape(finalidade));
    }
}
