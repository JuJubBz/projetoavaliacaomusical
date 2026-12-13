package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.ImagemResponseDTO;
import br.edu.ifba.riffreview.entity.Imagem;
import br.edu.ifba.riffreview.entity.Usuario;
import br.edu.ifba.riffreview.exception.RegraNegocioException;
import br.edu.ifba.riffreview.repository.ImagemRepository;
import br.edu.ifba.riffreview.repository.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/** Upload de imagens (LRH01), sem banco. */
@ExtendWith(MockitoExtension.class)
class ImagemServiceTest {

    /** Começo de um PNG de verdade (assinatura + início do cabeçalho). */
    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0x0D, 'I', 'H', 'D', 'R'};

    @Mock
    private ImagemRepository imagemRepository;

    @Mock
    private UsuarioRepository usuarioRepository;

    @InjectMocks
    private ImagemService imagemService;

    @Test
    void aceitaPngEDevolveOCaminho() {
        Usuario dono = new Usuario();
        dono.setId(7L);
        when(usuarioRepository.findById(7L)).thenReturn(Optional.of(dono));

        ImagemResponseDTO resposta = imagemService.salvar(new MockMultipartFile("arquivo", "foto.png", "image/png", PNG), 7L);

        assertEquals("image/png", resposta.tipoConteudo());
        assertTrue(resposta.url().startsWith("/api/imagens/"));
        verify(imagemRepository).save(any(Imagem.class));
    }

    @Test
    void recusaArquivoQueNaoEImagemMesmoComNomeDePng() {
        MockMultipartFile falso = new MockMultipartFile("arquivo", "virus.png", "image/png", "MZ isto nao e imagem".getBytes());
        assertThrows(RegraNegocioException.class, () -> imagemService.salvar(falso, 7L));
        verify(imagemRepository, never()).save(any());
    }

    @Test
    void recusaMaisDe5MB() {
        byte[] grande = new byte[(int) ImagemService.TAMANHO_MAXIMO + 1];
        System.arraycopy(PNG, 0, grande, 0, PNG.length);
        MockMultipartFile arquivo = new MockMultipartFile("arquivo", "grande.png", "image/png", grande);
        assertThrows(RegraNegocioException.class, () -> imagemService.salvar(arquivo, 7L));
    }

    @Test
    void reconheceJpegEWebp() {
        byte[] jpeg = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0, 0, 0, 0, 0, 0, 0, 0};
        byte[] webp = {'R', 'I', 'F', 'F', 0, 0, 0, 0, 'W', 'E', 'B', 'P'};
        assertEquals("image/jpeg", ImagemService.detectarTipo(jpeg));
        assertEquals("image/webp", ImagemService.detectarTipo(webp));
    }

    @Test
    void naoApagaImagemDeOutraPessoa() {
        Usuario outro = new Usuario();
        outro.setId(9L);
        Imagem imagem = new Imagem();
        imagem.setDono(outro);
        when(imagemRepository.findById("abc")).thenReturn(Optional.of(imagem));

        imagemService.apagarSeForDoUsuario("/api/imagens/abc", 7L);

        verify(imagemRepository, never()).delete(any());
    }

    @Test
    void enderecoDeImagemPrecisaSerNossoOuLink() {
        assertNull(ImagemService.validarUrl(""));
        assertEquals("/api/imagens/abc", ImagemService.validarUrl("/api/imagens/abc"));
        assertThrows(RegraNegocioException.class, () -> ImagemService.validarUrl("javascript:alert(1)"));
    }
}
