package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.entity.Seguidor;
import br.edu.ifba.riffreview.entity.Usuario;
import br.edu.ifba.riffreview.exception.RegraNegocioException;
import br.edu.ifba.riffreview.repository.SeguidorRepository;
import br.edu.ifba.riffreview.repository.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/** Regras de seguir pessoas, sem banco (repositórios simulados com Mockito). */
@ExtendWith(MockitoExtension.class)
class SeguidorServiceTest {

    @Mock
    private SeguidorRepository seguidorRepository;

    @Mock
    private UsuarioRepository usuarioRepository;

    @InjectMocks
    private SeguidorService seguidorService;

    private Usuario usuario(long id) {
        Usuario u = new Usuario();
        u.setId(id);
        return u;
    }

    @Test
    void naoDeixaSeguirASiMesmo() {
        assertThrows(RegraNegocioException.class, () -> seguidorService.seguirUsuario(1L, 1L));
        verify(seguidorRepository, never()).save(any());
    }

    @Test
    void seguirGravaUmaVez() {
        when(usuarioRepository.findById(2L)).thenReturn(Optional.of(usuario(2)));
        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(usuario(1)));
        when(seguidorRepository.existsBySeguidorIdAndSeguidoId(1L, 2L)).thenReturn(false);

        seguidorService.seguirUsuario(2L, 1L);

        verify(seguidorRepository).save(any(Seguidor.class));
    }

    @Test
    void seguirDeNovoNaoDuplica() {
        when(usuarioRepository.findById(2L)).thenReturn(Optional.of(usuario(2)));
        when(seguidorRepository.existsBySeguidorIdAndSeguidoId(1L, 2L)).thenReturn(true);

        seguidorService.seguirUsuario(2L, 1L);

        verify(seguidorRepository, never()).save(any());
    }
}
