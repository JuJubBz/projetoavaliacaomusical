package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.CodigoEnviadoResponseDTO;
import br.edu.ifba.riffreview.entity.FinalidadeCodigo;
import br.edu.ifba.riffreview.entity.Usuario;
import br.edu.ifba.riffreview.exception.ConflitoException;
import br.edu.ifba.riffreview.exception.EnvioEmailException;
import br.edu.ifba.riffreview.repository.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

/** Fluxos de cadastro e recuperação de senha por código, com e-mail e códigos simulados. */
@ExtendWith(MockitoExtension.class)
class AutenticacaoEmailServiceTest {

    @Spy
    private PasswordEncoder passwordEncoder = new BCryptPasswordEncoder(4);
    @Mock private UsuarioRepository usuarioRepository;
    @Mock private CodigoVerificacaoIService codigoService;
    @Mock private EmailService emailService;

    @InjectMocks
    private AutenticacaoEmailService service;

    @Test
    void cadastroComEmailQueJaTemContaNaoEnviaCodigo() {
        when(usuarioRepository.existsByEmailIgnoreCase("julia@exemplo.com")).thenReturn(true);

        assertThrows(ConflitoException.class, () -> service.enviarCodigoCadastro("Julia@Exemplo.com"));
        verifyNoInteractions(codigoService, emailService);
    }

    @Test
    void falhaNoEnvioDescartaOCodigo() {
        when(codigoService.gerar("nova@exemplo.com", FinalidadeCodigo.CADASTRO))
                .thenReturn(new CodigoVerificacaoIService.CodigoGerado(3L, "1234"));
        doThrow(new EnvioEmailException("falhou", null))
                .when(emailService).enviarCodigo("nova@exemplo.com", FinalidadeCodigo.CADASTRO, "1234");

        assertThrows(EnvioEmailException.class, () -> service.enviarCodigoCadastro("nova@exemplo.com"));
        verify(codigoService).descartar(3L);
    }

    @Test
    void recuperacaoRespondeIgualTendoOuNaoConta() {
        when(usuarioRepository.existsByEmailIgnoreCase("tem@exemplo.com")).thenReturn(true);
        when(codigoService.gerar("tem@exemplo.com", FinalidadeCodigo.RECUPERACAO_SENHA))
                .thenReturn(new CodigoVerificacaoIService.CodigoGerado(5L, "9876"));

        CodigoEnviadoResponseDTO comConta = service.solicitarRecuperacaoSenha("tem@exemplo.com");
        CodigoEnviadoResponseDTO semConta = service.solicitarRecuperacaoSenha("nao-tem@exemplo.com");

        assertEquals(comConta, semConta);
        verify(emailService).enviarCodigoEmSegundoPlano("tem@exemplo.com", FinalidadeCodigo.RECUPERACAO_SENHA, "9876", 5L);
        verify(codigoService, never()).gerar("nao-tem@exemplo.com", FinalidadeCodigo.RECUPERACAO_SENHA);
    }

    @Test
    void redefinirSenhaGravaHashNovoEDesbloqueiaLogin() {
        Usuario usuario = new Usuario();
        usuario.setEmail("julia@exemplo.com");
        usuario.setSenhaHash(passwordEncoder.encode("antiga123"));
        usuario.setTentativasFalhasLogin(3);
        usuario.setBloqueadoAte(LocalDateTime.now().plusMinutes(10));
        when(usuarioRepository.findByEmailIgnoreCase("julia@exemplo.com")).thenReturn(Optional.of(usuario));

        service.redefinirSenha("julia@exemplo.com", "token", "novaSenha9");

        verify(codigoService).consumirTokenRedefinicao("julia@exemplo.com", "token");
        assertTrue(passwordEncoder.matches("novaSenha9", usuario.getSenhaHash()));
        assertEquals(0, usuario.getTentativasFalhasLogin());
        assertNull(usuario.getBloqueadoAte());
    }

    @Test
    void senhaFracaNaoGastaOToken() {
        assertThrows(RuntimeException.class, () -> service.redefinirSenha("julia@exemplo.com", "token", "semnumeros"));
        verify(codigoService, never()).consumirTokenRedefinicao(anyString(), anyString());
        verify(usuarioRepository, never()).save(any());
    }

    @Test
    void emailHtmlTrazOCodigoOPrazoEOAviso() {
        String html = EmailService.html(FinalidadeCodigo.RECUPERACAO_SENHA, "4821");
        assertTrue(html.contains(">4<") && html.contains(">8<") && html.contains(">2<") && html.contains(">1<"));
        assertTrue(html.contains("expira em 10 minutos"));
        assertTrue(html.contains("Não compartilhe este código"));
        assertTrue(EmailService.textoSimples(FinalidadeCodigo.CADASTRO, "4821").contains("4821"));
    }
}
