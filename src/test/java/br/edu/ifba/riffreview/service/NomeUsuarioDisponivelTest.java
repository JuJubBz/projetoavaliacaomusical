package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.repository.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.*;

/** Conferência do @ enquanto a pessoa digita, sem banco. */
@ExtendWith(MockitoExtension.class)
class NomeUsuarioDisponivelTest {

    @Mock
    private UsuarioRepository usuarioRepository;

    @InjectMocks
    private UsuarioService usuarioService;

    @Test
    void formatoInvalidoNemConsultaOBanco() {
        assertFalse(usuarioService.nomeUsuarioDisponivel("ab", null));
        assertFalse(usuarioService.nomeUsuarioDisponivel("com espaço", null));
        verifyNoInteractions(usuarioRepository);
    }

    @Test
    void ocupadoPorOutraPessoa() {
        when(usuarioRepository.existsByNomeUsuarioAndIdNot("jubez", 7L)).thenReturn(true);
        assertFalse(usuarioService.nomeUsuarioDisponivel("Jubez", 7L));
    }

    @Test
    void livreParaVisitante() {
        when(usuarioRepository.existsByNomeUsuario("novo_nome")).thenReturn(false);
        assertTrue(usuarioService.nomeUsuarioDisponivel("novo_nome", null));
    }
}
