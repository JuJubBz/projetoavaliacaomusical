package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.ImagemResponseDTO;
import br.edu.ifba.riffreview.entity.Imagem;
import br.edu.ifba.riffreview.exception.RecursoNaoEncontradoException;
import br.edu.ifba.riffreview.exception.RegraNegocioException;
import br.edu.ifba.riffreview.repository.ImagemRepository;
import br.edu.ifba.riffreview.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Armazenamento de imagens (LRH01: até 5 MB; JPG, PNG ou WEBP).
 * O tipo é conferido pelos primeiros bytes do arquivo: renomear um .exe para .png não passa.
 */
@Service
@RequiredArgsConstructor
public class ImagemService implements ImagemIService {

    public static final long TAMANHO_MAXIMO = 5L * 1024 * 1024;
    public static final String PREFIXO_URL = "/api/imagens/";

    private final ImagemRepository imagemRepository;
    private final UsuarioRepository usuarioRepository;

    @Override
    @Transactional
    public ImagemResponseDTO salvar(MultipartFile arquivo, Long usuarioLogadoId) {
        if (arquivo == null || arquivo.isEmpty()) {
            throw new RegraNegocioException("Escolha uma imagem.");
        }
        if (arquivo.getSize() > TAMANHO_MAXIMO) {
            throw new RegraNegocioException("A imagem precisa ter até 5 MB.");
        }
        byte[] bytes;
        try {
            bytes = arquivo.getBytes();
        } catch (IOException e) {
            throw new RegraNegocioException("Não deu para ler a imagem.");
        }
        String tipo = detectarTipo(bytes);
        if (tipo == null) {
            throw new RegraNegocioException("Use uma imagem JPG, PNG ou WEBP.");
        }

        Imagem imagem = new Imagem();
        imagem.setId(UUID.randomUUID().toString());
        imagem.setDono(usuarioRepository.findById(usuarioLogadoId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário não encontrado: " + usuarioLogadoId)));
        imagem.setTipoConteudo(tipo);
        imagem.setTamanho(bytes.length);
        imagem.setConteudo(bytes);
        imagem.setCriadoEm(LocalDateTime.now());
        imagemRepository.save(imagem);

        return new ImagemResponseDTO(imagem.getId(), PREFIXO_URL + imagem.getId(), tipo, bytes.length);
    }

    @Override
    @Transactional(readOnly = true)
    public Imagem buscar(String id) {
        return imagemRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Imagem não encontrada."));
    }

    @Override
    @Transactional
    public void apagarSeForDoUsuario(String url, Long usuarioId) {
        String id = idDaUrl(url);
        if (id == null || usuarioId == null) return;
        imagemRepository.findById(id)
                .filter(imagem -> usuarioId.equals(imagem.getDono().getId()))
                .ifPresent(imagemRepository::delete);
    }

    /** "/api/imagens/abc" → "abc". Link de fora (Deezer etc.) ou vazio → null. */
    static String idDaUrl(String url) {
        if (url == null || !url.startsWith(PREFIXO_URL)) return null;
        String id = url.substring(PREFIXO_URL.length());
        return id.isBlank() ? null : id;
    }

    /**
     * Valida o endereço salvo em imagemUrl/fotoUrl: vazio (sem imagem), uma imagem nossa
     * ou um link https. Devolve null para "sem imagem".
     */
    public static String validarUrl(String valor) {
        if (valor == null || valor.isBlank()) return null;
        String url = valor.trim();
        if (url.startsWith(PREFIXO_URL) || url.startsWith("https://") || url.startsWith("http://")) return url;
        throw new RegraNegocioException("Endereço de imagem inválido. Envie a imagem pelo upload.");
    }

    /** Descobre o tipo pelos primeiros bytes (assinatura do formato). */
    static String detectarTipo(byte[] b) {
        if (b == null || b.length < 12) return null;
        if ((b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) return "image/jpeg";
        if ((b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') return "image/png";
        if (b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') return "image/webp";
        return null;
    }
}
