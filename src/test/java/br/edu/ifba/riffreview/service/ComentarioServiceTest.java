package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.entity.Avaliacao;
import br.edu.ifba.riffreview.entity.Comentario;
import br.edu.ifba.riffreview.entity.Usuario;
import br.edu.ifba.riffreview.exception.AcessoNegadoException;
import br.edu.ifba.riffreview.exception.RegraNegocioException;
import br.edu.ifba.riffreview.repository.ComentarioRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/** Regras de comentários, sem banco (repositórios simulados com Mockito). */
@ExtendWith(MockitoExtension.class)
class ComentarioServiceTest {

    @Mock
    private ComentarioRepository comentarioRepository;

    @InjectMocks
    private ComentarioService comentarioService;

    private Comentario comentario(long id, long avaliacaoId, long autorId, Comentario pai) {
        Avaliacao a = new Avaliacao();
        a.setId(avaliacaoId);
        Usuario autor = new Usuario();
        autor.setId(autorId);
        Comentario c = new Comentario();
        c.setId(id);
        c.setAvaliacao(a);
        c.setAutor(autor);
        c.setPai(pai);
        c.setTexto("oi");
        return c;
    }

    @Test
    void respostaDeRespostaFicaNoComentarioPrincipal() {
        Comentario principal = comentario(1, 10, 5, null);
        Comentario resposta = comentario(2, 10, 6, principal);
        when(comentarioRepository.findById(2L)).thenReturn(Optional.of(resposta));

        assertSame(principal, comentarioService.definirPai(2L, 10L));
    }

    @Test
    void naoDeixaResponderComentarioDeOutraAvaliacao() {
        when(comentarioRepository.findById(1L)).thenReturn(Optional.of(comentario(1, 99, 5, null)));
        assertThrows(RegraNegocioException.class, () -> comentarioService.definirPai(1L, 10L));
    }

    @Test
    void soOAutorEditaOComentario() {
        when(comentarioRepository.findById(1L)).thenReturn(Optional.of(comentario(1, 10, 5, null)));
        assertThrows(AcessoNegadoException.class, () -> comentarioService.editar(1L, "novo", 6L));
        assertThrows(AcessoNegadoException.class, () -> comentarioService.excluir(1L, 6L));
        verify(comentarioRepository, never()).save(any());
        verify(comentarioRepository, never()).delete(any());
    }
}
