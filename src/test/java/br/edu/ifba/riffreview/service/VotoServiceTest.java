package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.entity.Avaliacao;
import br.edu.ifba.riffreview.entity.GrupoVoto;
import br.edu.ifba.riffreview.entity.TipoVoto;
import br.edu.ifba.riffreview.entity.Usuario;
import br.edu.ifba.riffreview.entity.VotoAvaliacao;
import br.edu.ifba.riffreview.exception.RecursoNaoEncontradoException;
import br.edu.ifba.riffreview.exception.RegraNegocioException;
import br.edu.ifba.riffreview.repository.AvaliacaoRepository;
import br.edu.ifba.riffreview.repository.UsuarioRepository;
import br.edu.ifba.riffreview.repository.VotoAvaliacaoRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/** Regras de voto, sem banco (repositórios simulados com Mockito). */
@ExtendWith(MockitoExtension.class)
class VotoServiceTest {

    @Mock
    private VotoAvaliacaoRepository votoRepository;

    @Mock
    private AvaliacaoRepository avaliacaoRepository;

    @Mock
    private UsuarioRepository usuarioRepository;

    @InjectMocks
    private VotoService votoService;

    private Avaliacao avaliacao() {
        Avaliacao a = new Avaliacao();
        a.setId(10L);
        return a;
    }

    @Test
    void trocarDeUtilParaNaoUtilAtualizaOMesmoVoto() {
        Usuario usuario = new Usuario();
        usuario.setId(1L);
        VotoAvaliacao existente = new VotoAvaliacao(usuario, avaliacao(), TipoVoto.UTIL);
        when(avaliacaoRepository.findById(10L)).thenReturn(Optional.of(avaliacao()));
        when(votoRepository.findByUsuarioIdAndAvaliacaoIdAndGrupo(1L, 10L, GrupoVoto.UTILIDADE))
                .thenReturn(Optional.of(existente));

        votoService.votar(10L, TipoVoto.NAO_UTIL, 1L);

        verify(votoRepository).save(existente);
        verify(usuarioRepository, never()).findById(any());
        assertEquals(TipoVoto.NAO_UTIL, existente.getTipo());
        assertSame(GrupoVoto.UTILIDADE, existente.getGrupo());
    }

    @Test
    void votarEmAvaliacaoQueNaoExisteDa404() {
        when(avaliacaoRepository.findById(99L)).thenReturn(Optional.empty());
        assertThrows(RecursoNaoEncontradoException.class, () -> votoService.votar(99L, TipoVoto.UTIL, 1L));
        verify(votoRepository, never()).save(any());
    }

    @Test
    void concordoEDiscordoNaoSaoMaisAceitos() {
        assertThrows(RegraNegocioException.class, () -> votoService.votar(1L, TipoVoto.CONCORDO, 1L));
        assertThrows(RegraNegocioException.class, () -> votoService.votar(1L, TipoVoto.DISCORDO, 1L));
    }
}
