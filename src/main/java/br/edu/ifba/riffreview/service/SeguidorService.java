package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.ArtistaResponseDTO;
import br.edu.ifba.riffreview.dto.RedeResponseDTO;
import br.edu.ifba.riffreview.dto.UsuarioPublicoDTO;
import br.edu.ifba.riffreview.entity.Artista;
import br.edu.ifba.riffreview.entity.ArtistaSeguido;
import br.edu.ifba.riffreview.entity.Seguidor;
import br.edu.ifba.riffreview.entity.Usuario;
import br.edu.ifba.riffreview.exception.RecursoNaoEncontradoException;
import br.edu.ifba.riffreview.exception.RegraNegocioException;
import br.edu.ifba.riffreview.mapper.ArtistaMapper;
import br.edu.ifba.riffreview.mapper.UsuarioMapper;
import br.edu.ifba.riffreview.repository.ArtistaRepository;
import br.edu.ifba.riffreview.repository.ArtistaSeguidoRepository;
import br.edu.ifba.riffreview.repository.AvaliacaoRepository;
import br.edu.ifba.riffreview.repository.SeguidorRepository;
import br.edu.ifba.riffreview.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * RF24 (seguir pessoas, amizade = um segue o outro) e RF25 (seguir artistas).
 * Seguir de novo quem já segue, ou deixar de seguir quem não segue, não dá erro:
 * o resultado final é o mesmo, então o front pode repetir a chamada sem medo.
 */
@Service
@RequiredArgsConstructor
public class SeguidorService implements SeguidorIService {

    private final SeguidorRepository seguidorRepository;
    private final ArtistaSeguidoRepository artistaSeguidoRepository;
    private final UsuarioRepository usuarioRepository;
    private final ArtistaRepository artistaRepository;
    private final AvaliacaoRepository avaliacaoRepository;
    private final UsuarioMapper usuarioMapper;
    private final ArtistaMapper artistaMapper;

    /* ---------- pessoas (RF24) ---------- */

    @Override
    @Transactional
    public void seguirUsuario(Long seguidoId, Long usuarioLogadoId) {
        if (seguidoId.equals(usuarioLogadoId)) {
            throw new RegraNegocioException("Você não pode seguir a si mesmo.");
        }
        Usuario seguido = buscarUsuario(seguidoId);
        if (seguidorRepository.existsBySeguidorIdAndSeguidoId(usuarioLogadoId, seguidoId)) return;
        seguidorRepository.save(new Seguidor(buscarUsuario(usuarioLogadoId), seguido));
    }

    @Override
    @Transactional
    public void deixarDeSeguirUsuario(Long seguidoId, Long usuarioLogadoId) {
        seguidorRepository.findBySeguidorIdAndSeguidoId(usuarioLogadoId, seguidoId)
                .ifPresent(seguidorRepository::delete);
    }

    @Override
    @Transactional
    public void removerSeguidor(Long seguidorId, Long usuarioLogadoId) {
        seguidorRepository.findBySeguidorIdAndSeguidoId(seguidorId, usuarioLogadoId)
                .ifPresent(seguidorRepository::delete);
    }

    @Override
    @Transactional(readOnly = true)
    public List<UsuarioPublicoDTO> listarSeguindo(Long usuarioId) {
        buscarUsuario(usuarioId);
        return seguidorRepository.listarSeguindo(usuarioId).stream()
                .map(s -> usuarioMapper.toPublico(s.getSeguido()))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<UsuarioPublicoDTO> listarSeguidores(Long usuarioId) {
        buscarUsuario(usuarioId);
        return seguidorRepository.listarSeguidores(usuarioId).stream()
                .map(s -> usuarioMapper.toPublico(s.getSeguidor()))
                .toList();
    }

    /* ---------- artistas (RF25) ---------- */

    @Override
    @Transactional
    public void seguirArtista(Long artistaId, Long usuarioLogadoId) {
        Artista artista = artistaRepository.findById(artistaId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Artista não encontrado: " + artistaId));
        if (artistaSeguidoRepository.existsByUsuarioIdAndArtistaId(usuarioLogadoId, artistaId)) return;
        artistaSeguidoRepository.save(new ArtistaSeguido(buscarUsuario(usuarioLogadoId), artista));
    }

    @Override
    @Transactional
    public void deixarDeSeguirArtista(Long artistaId, Long usuarioLogadoId) {
        artistaSeguidoRepository.findByUsuarioIdAndArtistaId(usuarioLogadoId, artistaId)
                .ifPresent(artistaSeguidoRepository::delete);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ArtistaResponseDTO> listarArtistasSeguidos(Long usuarioId) {
        buscarUsuario(usuarioId);
        return artistaSeguidoRepository.listarDoUsuario(usuarioId).stream()
                .map(ArtistaSeguido::getArtista)
                .map(a -> artistaMapper.toResponse(
                        a,
                        avaliacaoRepository.calcularMediaPorArtista(a.getId()),
                        avaliacaoRepository.contarPorArtista(a.getId())))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public RedeResponseDTO buscarRede(Long usuarioId) {
        return new RedeResponseDTO(listarSeguindo(usuarioId), listarSeguidores(usuarioId), listarArtistasSeguidos(usuarioId));
    }

    private Usuario buscarUsuario(Long id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário não encontrado: " + id));
    }
}
