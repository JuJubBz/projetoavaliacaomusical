package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.entity.FinalidadeCodigo;
import br.edu.ifba.riffreview.entity.Usuario;
import br.edu.ifba.riffreview.exception.CodigoVerificacaoException;
import br.edu.ifba.riffreview.exception.ConflitoException;
import br.edu.ifba.riffreview.exception.EnvioEmailException;
import br.edu.ifba.riffreview.exception.RegraNegocioException;
import br.edu.ifba.riffreview.mapper.UsuarioMapper;
import br.edu.ifba.riffreview.repository.ArtistaSeguidoRepository;
import br.edu.ifba.riffreview.repository.AvaliacaoRepository;
import br.edu.ifba.riffreview.repository.ComentarioRepository;
import br.edu.ifba.riffreview.repository.CurtidaComentarioRepository;
import br.edu.ifba.riffreview.repository.SeguidorRepository;
import br.edu.ifba.riffreview.repository.UsuarioRepository;
import br.edu.ifba.riffreview.repository.VotoAvaliacaoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

/** RF07 · Gerenciar conta, sem banco (repositórios simulados; o BCrypt é o de verdade). */
@ExtendWith(MockitoExtension.class)
class ContaServiceTest {

    @Spy
    private PasswordEncoder passwordEncoder = new BCryptPasswordEncoder(4);

    @Mock private UsuarioRepository usuarioRepository;
    @Mock private SeguidorRepository seguidorRepository;
    @Mock private ArtistaSeguidoRepository artistaSeguidoRepository;
    @Mock private VotoAvaliacaoRepository votoRepository;
    @Mock private CurtidaComentarioRepository curtidaComentarioRepository;
    @Mock private ComentarioRepository comentarioRepository;
    @Mock private AvaliacaoRepository avaliacaoRepository;
    @Mock private CodigoVerificacaoIService codigoService;
    @Mock private EmailService emailService;
    @Mock private UsuarioMapper usuarioMapper;

    @InjectMocks
    private ContaService contaService;

    private Usuario usuario;

    @BeforeEach
    void criarUsuario() {
        usuario = new Usuario();
        usuario.setId(7L);
        usuario.setEmail("julia@exemplo.com");
        usuario.setNome("Julia Freitas");
        usuario.setSenhaHash(passwordEncoder.encode("senha1234"));
        when(usuarioRepository.findById(7L)).thenReturn(Optional.of(usuario));
    }

    @Test
    void senhaErradaNaoExcluiNada() {
        assertThrows(RegraNegocioException.class, () -> contaService.excluirConta(7L, "errada123"));
        verify(usuarioRepository, never()).delete(any());
        verifyNoInteractions(avaliacaoRepository, seguidorRepository);
    }

    @Test
    void excluirApagaOQueEDaPessoaAntesDaConta() {
        contaService.excluirConta(7L, "senha1234");

        InOrder ordem = inOrder(seguidorRepository, comentarioRepository, avaliacaoRepository, usuarioRepository);
        ordem.verify(seguidorRepository).apagarDoUsuario(7L);
        ordem.verify(comentarioRepository).apagarDoAutor(7L);
        ordem.verify(avaliacaoRepository).apagarDoAutor(7L);
        ordem.verify(usuarioRepository).delete(usuario);
    }

    @Test
    void emailDeOutraContaDa409() {
        when(usuarioRepository.existsByEmailIgnoreCase("ana@exemplo.com")).thenReturn(true);
        assertThrows(ConflitoException.class, () -> contaService.solicitarTrocaEmail(7L, "Ana@Exemplo.com", "senha1234"));
        verifyNoInteractions(codigoService, emailService);
        verify(usuarioRepository, never()).save(any());
    }

    @Test
    void pedirTrocaDeEmailComSenhaErradaNaoMandaCodigo() {
        assertThrows(RegraNegocioException.class, () -> contaService.solicitarTrocaEmail(7L, "nova@exemplo.com", "errada123"));
        verifyNoInteractions(codigoService, emailService);
    }

    @Test
    void pedirTrocaDeEmailMandaCodigoParaONovoEnderecoSemTrocarAinda() {
        when(codigoService.gerar("7|nova@exemplo.com", FinalidadeCodigo.TROCA_EMAIL))
                .thenReturn(new CodigoVerificacaoIService.CodigoGerado(1L, "1234"));

        contaService.solicitarTrocaEmail(7L, " Nova@Exemplo.com ", "senha1234");

        verify(emailService).enviarCodigo("nova@exemplo.com", FinalidadeCodigo.TROCA_EMAIL, "1234");
        assertEquals("julia@exemplo.com", usuario.getEmail());
        verify(usuarioRepository, never()).save(any());
    }

    @Test
    void falhaNoEnvioDescartaOCodigo() {
        when(codigoService.gerar(anyString(), any())).thenReturn(new CodigoVerificacaoIService.CodigoGerado(9L, "1234"));
        doThrow(new EnvioEmailException("falhou", null)).when(emailService).enviarCodigo(anyString(), any(), anyString());

        assertThrows(EnvioEmailException.class, () -> contaService.solicitarTrocaEmail(7L, "nova@exemplo.com", "senha1234"));
        verify(codigoService).descartar(9L);
    }

    @Test
    void codigoErradoNaoTrocaOEmail() {
        doThrow(new CodigoVerificacaoException("Código incorreto.")).when(codigoService)
                .confirmar("7|nova@exemplo.com", FinalidadeCodigo.TROCA_EMAIL, "0000");

        assertThrows(CodigoVerificacaoException.class, () -> contaService.confirmarTrocaEmail(7L, "nova@exemplo.com", "0000"));
        assertEquals("julia@exemplo.com", usuario.getEmail());
        verify(usuarioRepository, never()).save(any());
    }

    @Test
    void codigoCertoTrocaOEmail() {
        contaService.confirmarTrocaEmail(7L, "Nova@Exemplo.com", "1234");

        verify(codigoService).confirmar("7|nova@exemplo.com", FinalidadeCodigo.TROCA_EMAIL, "1234");
        assertEquals("nova@exemplo.com", usuario.getEmail());
        verify(usuarioRepository).save(usuario);
    }

    @Test
    void emailOcupadoDepoisDoCodigoNaoTroca() {
        when(usuarioRepository.existsByEmailIgnoreCase("nova@exemplo.com")).thenReturn(true);
        assertThrows(ConflitoException.class, () -> contaService.confirmarTrocaEmail(7L, "nova@exemplo.com", "1234"));
        verifyNoInteractions(codigoService);
        assertEquals("julia@exemplo.com", usuario.getEmail());
    }

    @Test
    void trocarNomePedeASenha() {
        assertThrows(RegraNegocioException.class, () -> contaService.alterarNome(7L, "Outro Nome", "errada123"));
        assertEquals("Julia Freitas", usuario.getNome());
        verify(usuarioRepository, never()).save(any());
    }

    @Test
    void trocarNomeComASenhaCerta() {
        contaService.alterarNome(7L, "  Julia   Maria ", "senha1234");
        assertEquals("Julia Maria", usuario.getNome());
        verify(usuarioRepository).save(usuario);
    }

    @Test
    void novaSenhaPrecisaSeguirARegra() {
        assertThrows(RegraNegocioException.class, () -> contaService.alterarSenha(7L, "senha1234", "somenteletras"));
        verify(usuarioRepository, never()).save(any());
    }

    @Test
    void trocarSenhaGuardaONovoHash() {
        contaService.alterarSenha(7L, "senha1234", "outra5678");
        verify(usuarioRepository).save(usuario);
        assertTrue(passwordEncoder.matches("outra5678", usuario.getSenhaHash()));
    }
}
