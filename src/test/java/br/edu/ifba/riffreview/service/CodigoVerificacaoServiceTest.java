package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.entity.CodigoVerificacao;
import br.edu.ifba.riffreview.entity.FinalidadeCodigo;
import br.edu.ifba.riffreview.exception.CodigoVerificacaoException;
import br.edu.ifba.riffreview.exception.MuitasTentativasException;
import br.edu.ifba.riffreview.repository.CodigoVerificacaoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/** Regras dos códigos por e-mail, sem banco (repositório simulado). */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class CodigoVerificacaoServiceTest {

    private static final String EMAIL = "julia@exemplo.com";
    private static final String SEGREDO = "chave-de-teste-com-mais-de-32-caracteres!!";

    @Mock
    private CodigoVerificacaoRepository repository;

    private CodigoVerificacaoService service;

    @BeforeEach
    void montar() {
        service = new CodigoVerificacaoService(repository, SEGREDO);
        when(repository.save(any(CodigoVerificacao.class))).thenAnswer(inv -> {
            CodigoVerificacao c = inv.getArgument(0);
            if (c.getId() == null) c.setId(1L);
            return c;
        });
    }

    /** Um código ainda válido, como se tivesse acabado de ser gerado. */
    private CodigoVerificacao registro(FinalidadeCodigo finalidadeDoHash, String codigo) {
        CodigoVerificacao c = new CodigoVerificacao();
        c.setId(10L);
        c.setEmail(EMAIL);
        c.setFinalidade(finalidadeDoHash);
        c.setCodigoHash(service.hashDoCodigo(EMAIL, finalidadeDoHash, codigo));
        c.setCriadoEm(LocalDateTime.now().minusMinutes(1));
        c.setExpiraEm(LocalDateTime.now().plusMinutes(9));
        return c;
    }

    private void ultimoCodigoE(FinalidadeCodigo finalidade, CodigoVerificacao c) {
        when(repository.findFirstByEmailAndFinalidadeOrderByCriadoEmDesc(EMAIL, finalidade)).thenReturn(Optional.of(c));
    }

    @Test
    void geraCodigoDeQuatroDigitosGuardandoSoOHash() {
        when(repository.findFirstByEmailAndFinalidadeOrderByCriadoEmDesc(any(), any())).thenReturn(Optional.empty());

        CodigoVerificacaoIService.CodigoGerado gerado = service.gerar("  Julia@Exemplo.com ", FinalidadeCodigo.CADASTRO);

        assertTrue(gerado.codigo().matches("\\d{4}"));
        ArgumentCaptor<CodigoVerificacao> salvo = ArgumentCaptor.forClass(CodigoVerificacao.class);
        verify(repository).save(salvo.capture());
        assertEquals(EMAIL, salvo.getValue().getEmail());
        assertNotEquals(gerado.codigo(), salvo.getValue().getCodigoHash());
        assertEquals(64, salvo.getValue().getCodigoHash().length());
        assertEquals(salvo.getValue().getCriadoEm().plusMinutes(10), salvo.getValue().getExpiraEm());
        // O pedido novo invalida os anteriores do mesmo e-mail e finalidade
        verify(repository).invalidarAtivos(eq(EMAIL), eq(FinalidadeCodigo.CADASTRO), any());
    }

    @Test
    void naoDeixaPedirOutroCodigoAntesDeUmMinuto() {
        CodigoVerificacao recente = registro(FinalidadeCodigo.CADASTRO, "1234");
        recente.setCriadoEm(LocalDateTime.now().minusSeconds(20));
        ultimoCodigoE(FinalidadeCodigo.CADASTRO, recente);

        assertThrows(MuitasTentativasException.class, () -> service.gerar(EMAIL, FinalidadeCodigo.CADASTRO));
        verify(repository, never()).save(any());
    }

    @Test
    void limitaCincoCodigosPorHora() {
        CodigoVerificacao antigo = registro(FinalidadeCodigo.CADASTRO, "1234");
        antigo.setCriadoEm(LocalDateTime.now().minusMinutes(5));
        ultimoCodigoE(FinalidadeCodigo.CADASTRO, antigo);
        when(repository.countByEmailAndFinalidadeAndCriadoEmAfter(eq(EMAIL), eq(FinalidadeCodigo.CADASTRO), any())).thenReturn(5L);

        assertThrows(MuitasTentativasException.class, () -> service.gerar(EMAIL, FinalidadeCodigo.CADASTRO));
    }

    @Test
    void codigoCertoFicaMarcadoComoUsado() {
        CodigoVerificacao c = registro(FinalidadeCodigo.CADASTRO, "4821");
        ultimoCodigoE(FinalidadeCodigo.CADASTRO, c);

        service.confirmar(EMAIL, FinalidadeCodigo.CADASTRO, "4821");

        assertNotNull(c.getUsadoEm());
    }

    @Test
    void codigoUsadoNaoValeDeNovo() {
        CodigoVerificacao c = registro(FinalidadeCodigo.CADASTRO, "4821");
        c.setUsadoEm(LocalDateTime.now());
        ultimoCodigoE(FinalidadeCodigo.CADASTRO, c);

        CodigoVerificacaoException erro = assertThrows(CodigoVerificacaoException.class,
                () -> service.confirmar(EMAIL, FinalidadeCodigo.CADASTRO, "4821"));
        assertTrue(erro.getMessage().contains("já foi usado"));
    }

    @Test
    void codigoErradoContaTentativaEBloqueiaNaQuinta() {
        CodigoVerificacao c = registro(FinalidadeCodigo.CADASTRO, "4821");
        ultimoCodigoE(FinalidadeCodigo.CADASTRO, c);

        for (int i = 1; i <= 4; i++) {
            CodigoVerificacaoException erro = assertThrows(CodigoVerificacaoException.class,
                    () -> service.confirmar(EMAIL, FinalidadeCodigo.CADASTRO, "0000"));
            assertTrue(erro.getMessage().startsWith("Código incorreto"));
            assertEquals(i, c.getTentativas());
        }
        assertThrows(MuitasTentativasException.class, () -> service.confirmar(EMAIL, FinalidadeCodigo.CADASTRO, "0000"));
        assertNotNull(c.getInvalidadoEm());
        // Depois do bloqueio, nem o código certo vale
        assertThrows(MuitasTentativasException.class, () -> service.confirmar(EMAIL, FinalidadeCodigo.CADASTRO, "4821"));
        assertNull(c.getUsadoEm());
    }

    @Test
    void codigoVencidoNaoVale() {
        CodigoVerificacao c = registro(FinalidadeCodigo.CADASTRO, "4821");
        c.setExpiraEm(LocalDateTime.now().minusSeconds(1));
        ultimoCodigoE(FinalidadeCodigo.CADASTRO, c);

        CodigoVerificacaoException erro = assertThrows(CodigoVerificacaoException.class,
                () -> service.confirmar(EMAIL, FinalidadeCodigo.CADASTRO, "4821"));
        assertTrue(erro.getMessage().contains("expirou"));
        assertNull(c.getUsadoEm());
    }

    @Test
    void codigoDeCadastroNaoServeParaRecuperarSenha() {
        // Mesmo que o registro aparecesse na busca, o hash leva a finalidade e não bate
        CodigoVerificacao doCadastro = registro(FinalidadeCodigo.CADASTRO, "4821");
        ultimoCodigoE(FinalidadeCodigo.RECUPERACAO_SENHA, doCadastro);

        assertThrows(CodigoVerificacaoException.class, () -> service.confirmarRecuperacao(EMAIL, "4821"));
        assertNull(doCadastro.getUsadoEm());
    }

    @Test
    void tokenDeRecuperacaoValeUmaVezSoParaOMesmoEmail() {
        CodigoVerificacao c = registro(FinalidadeCodigo.RECUPERACAO_SENHA, "7310");
        ultimoCodigoE(FinalidadeCodigo.RECUPERACAO_SENHA, c);

        String token = service.confirmarRecuperacao(EMAIL, "7310");
        assertNotNull(c.getUsadoEm());
        assertNotEquals(token, c.getTokenHash());
        when(repository.findByTokenHash(c.getTokenHash())).thenReturn(Optional.of(c));

        assertThrows(CodigoVerificacaoException.class, () -> service.consumirTokenRedefinicao("outra@exemplo.com", token));
        service.consumirTokenRedefinicao(EMAIL, token);
        assertNotNull(c.getTokenUsadoEm());
        assertThrows(CodigoVerificacaoException.class, () -> service.consumirTokenRedefinicao(EMAIL, token));
    }

    @Test
    void codigoSemQuatroDigitosNemEhConsultado() {
        assertThrows(CodigoVerificacaoException.class, () -> service.confirmar(EMAIL, FinalidadeCodigo.CADASTRO, "12a4"));
        verify(repository, never()).findFirstByEmailAndFinalidadeOrderByCriadoEmDesc(any(), any());
    }
}
