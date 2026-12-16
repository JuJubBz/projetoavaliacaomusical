package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.CodigoEnviadoResponseDTO;
import br.edu.ifba.riffreview.dto.TokenRedefinicaoResponseDTO;
import br.edu.ifba.riffreview.entity.FinalidadeCodigo;
import br.edu.ifba.riffreview.entity.Usuario;
import br.edu.ifba.riffreview.exception.CodigoVerificacaoException;
import br.edu.ifba.riffreview.exception.ConflitoException;
import br.edu.ifba.riffreview.exception.EnvioEmailException;
import br.edu.ifba.riffreview.exception.MuitasTentativasException;
import br.edu.ifba.riffreview.exception.RegraNegocioException;
import br.edu.ifba.riffreview.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Fluxos com código por e-mail:
 * - cadastro: envia o código; a conta só é criada quando o código volta no POST /api/usuarios;
 * - recuperação: envia o código, troca o código certo por um token e com o token troca a senha.
 *
 * Na recuperação, a resposta é sempre a mesma e o e-mail sai em segundo plano, para não
 * revelar quais e-mails têm conta.
 */
@Service
@RequiredArgsConstructor
public class AutenticacaoEmailService implements AutenticacaoEmailIService {

    private static final String MENSAGEM_RECUPERACAO =
            "Se houver uma conta com este e-mail, enviamos um código para ele.";

    private final UsuarioRepository usuarioRepository;
    private final CodigoVerificacaoIService codigoService;
    private final EmailService emailService;
    private final PasswordEncoder passwordEncoder;

    @Override
    public CodigoEnviadoResponseDTO enviarCodigoCadastro(String email) {
        String emailNormal = CodigoVerificacaoService.normalizar(email);
        if (usuarioRepository.existsByEmailIgnoreCase(emailNormal)) {
            throw new ConflitoException("Já existe uma conta com este e-mail.");
        }
        CodigoVerificacaoIService.CodigoGerado gerado = codigoService.gerar(emailNormal, FinalidadeCodigo.CADASTRO);
        try {
            emailService.enviarCodigo(emailNormal, FinalidadeCodigo.CADASTRO, gerado.codigo());
        } catch (EnvioEmailException ex) {
            // Sem e-mail, o código não serve: apaga para a pessoa poder pedir outro na hora
            codigoService.descartar(gerado.id());
            throw ex;
        }
        return resposta("Enviamos um código de 4 números para " + emailNormal + ".");
    }

    @Override
    public CodigoEnviadoResponseDTO solicitarRecuperacaoSenha(String email) {
        String emailNormal = CodigoVerificacaoService.normalizar(email);
        if (usuarioRepository.existsByEmailIgnoreCase(emailNormal)) {
            try {
                CodigoVerificacaoIService.CodigoGerado gerado =
                        codigoService.gerar(emailNormal, FinalidadeCodigo.RECUPERACAO_SENHA);
                emailService.enviarCodigoEmSegundoPlano(emailNormal, FinalidadeCodigo.RECUPERACAO_SENHA,
                        gerado.codigo(), gerado.id());
            } catch (MuitasTentativasException ignorada) {
                // Pedido repetido cedo demais: nenhum e-mail novo, mas a resposta continua igual
            }
        }
        return resposta(MENSAGEM_RECUPERACAO);
    }

    @Override
    public TokenRedefinicaoResponseDTO verificarCodigoRecuperacao(String email, String codigo) {
        String token = codigoService.confirmarRecuperacao(email, codigo);
        return new TokenRedefinicaoResponseDTO(token, CodigoVerificacaoService.VALIDADE_TOKEN_MINUTOS);
    }

    @Override
    @Transactional
    public void redefinirSenha(String email, String tokenRedefinicao, String novaSenha) {
        // A regra da senha vem antes de gastar o token: se a senha for fraca, dá para tentar de novo
        UsuarioService.validarPoliticaSenha(novaSenha);
        String emailNormal = CodigoVerificacaoService.normalizar(email);
        codigoService.consumirTokenRedefinicao(emailNormal, tokenRedefinicao);

        Usuario usuario = usuarioRepository.findByEmailIgnoreCase(emailNormal)
                .orElseThrow(() -> new CodigoVerificacaoException("Este pedido de troca de senha não vale mais. Peça um novo código."));
        if (usuario.getSenhaHash() != null && passwordEncoder.matches(novaSenha, usuario.getSenhaHash())) {
            // A transação volta atrás e o token continua valendo para a próxima tentativa
            throw new RegraNegocioException("A nova senha precisa ser diferente da atual.");
        }
        usuario.setSenhaHash(passwordEncoder.encode(novaSenha));
        // Quem acabou de provar que é dono do e-mail não fica preso no bloqueio por senha errada
        usuario.setTentativasFalhasLogin(0);
        usuario.setBloqueadoAte(null);
        usuarioRepository.save(usuario);
    }

    private static CodigoEnviadoResponseDTO resposta(String mensagem) {
        return new CodigoEnviadoResponseDTO(mensagem,
                CodigoVerificacaoService.INTERVALO_REENVIO_SEGUNDOS,
                CodigoVerificacaoService.VALIDADE_MINUTOS);
    }
}
