package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.ComentarioRequestDTO;
import br.edu.ifba.riffreview.dto.ComentarioResponseDTO;
import br.edu.ifba.riffreview.dto.CurtidaComentarioResponseDTO;
import br.edu.ifba.riffreview.entity.Avaliacao;
import br.edu.ifba.riffreview.entity.Comentario;
import br.edu.ifba.riffreview.entity.CurtidaComentario;
import br.edu.ifba.riffreview.entity.Usuario;
import br.edu.ifba.riffreview.exception.AcessoNegadoException;
import br.edu.ifba.riffreview.exception.RecursoNaoEncontradoException;
import br.edu.ifba.riffreview.exception.RegraNegocioException;
import br.edu.ifba.riffreview.repository.AvaliacaoRepository;
import br.edu.ifba.riffreview.repository.ComentarioRepository;
import br.edu.ifba.riffreview.repository.CurtidaComentarioRepository;
import br.edu.ifba.riffreview.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * RF21 (comentar), RF22 (responder, um nível só) e RF23 (curtir comentário).
 * Só o autor do comentário edita ou exclui.
 */
@Service
@RequiredArgsConstructor
public class ComentarioService implements ComentarioIService {

    private final ComentarioRepository comentarioRepository;
    private final CurtidaComentarioRepository curtidaRepository;
    private final AvaliacaoRepository avaliacaoRepository;
    private final UsuarioRepository usuarioRepository;

    @Override
    @Transactional(readOnly = true)
    public List<ComentarioResponseDTO> listar(Long avaliacaoId, Long usuarioLogadoId) {
        buscarAvaliacao(avaliacaoId);
        List<Comentario> todos = comentarioRepository.listarDaAvaliacao(avaliacaoId);
        List<Long> ids = todos.stream().map(Comentario::getId).toList();
        Map<Long, Long> curtidas = curtidaRepository.contarPorComentario(ids);
        Set<Long> curtidosPorMim = curtidaRepository.curtidosPor(usuarioLogadoId, ids);

        // Monta os fios: principais (mais novos primeiro) com as respostas em ordem de chegada
        Map<Long, List<ComentarioResponseDTO>> respostas = new LinkedHashMap<>();
        for (Comentario c : todos) {
            if (c.getPai() != null) {
                respostas.computeIfAbsent(c.getPai().getId(), k -> new ArrayList<>())
                        .add(montar(c, curtidas, curtidosPorMim, List.of()));
            }
        }
        List<ComentarioResponseDTO> principais = new ArrayList<>();
        for (Comentario c : todos) {
            if (c.getPai() == null) {
                principais.add(0, montar(c, curtidas, curtidosPorMim, respostas.getOrDefault(c.getId(), List.of())));
            }
        }
        return principais;
    }

    @Override
    @Transactional
    public ComentarioResponseDTO comentar(Long avaliacaoId, ComentarioRequestDTO dto, Long usuarioLogadoId) {
        Avaliacao avaliacao = buscarAvaliacao(avaliacaoId);
        Comentario novo = new Comentario();
        novo.setAvaliacao(avaliacao);
        novo.setAutor(buscarUsuario(usuarioLogadoId));
        novo.setTexto(dto.texto().trim());
        novo.setPai(definirPai(dto.respostaA(), avaliacaoId));
        novo.setCriadoEm(LocalDateTime.now());
        Comentario salvo = comentarioRepository.save(novo);
        return montar(salvo, Map.of(), Set.of(), List.of());
    }

    /** Resposta de resposta vira resposta do mesmo comentário principal (um nível só). */
    Comentario definirPai(Long respostaA, Long avaliacaoId) {
        if (respostaA == null) return null;
        Comentario respondido = buscarComentario(respostaA);
        if (!respondido.getAvaliacao().getId().equals(avaliacaoId)) {
            throw new RegraNegocioException("Esse comentário é de outra avaliação.");
        }
        return respondido.getPai() != null ? respondido.getPai() : respondido;
    }

    @Override
    @Transactional
    public ComentarioResponseDTO editar(Long comentarioId, String texto, Long usuarioLogadoId) {
        Comentario comentario = buscarComentario(comentarioId);
        validarAutoria(comentario, usuarioLogadoId, "editar");
        comentario.setTexto(texto.trim());
        comentario.setEditadoEm(LocalDateTime.now());
        Comentario salvo = comentarioRepository.save(comentario);
        List<Long> id = List.of(salvo.getId());
        return montar(salvo, curtidaRepository.contarPorComentario(id), curtidaRepository.curtidosPor(usuarioLogadoId, id), List.of());
    }

    @Override
    @Transactional
    public void excluir(Long comentarioId, Long usuarioLogadoId) {
        Comentario comentario = buscarComentario(comentarioId);
        validarAutoria(comentario, usuarioLogadoId, "excluir");
        // Respostas e curtidas saem junto pelo ON DELETE CASCADE do banco
        comentarioRepository.delete(comentario);
    }

    @Override
    @Transactional
    public CurtidaComentarioResponseDTO curtir(Long comentarioId, boolean curtir, Long usuarioLogadoId) {
        Comentario comentario = buscarComentario(comentarioId);
        boolean jaCurtiu = curtidaRepository.existsByUsuarioIdAndComentarioId(usuarioLogadoId, comentarioId);
        if (curtir && !jaCurtiu) {
            curtidaRepository.save(new CurtidaComentario(buscarUsuario(usuarioLogadoId), comentario));
        } else if (!curtir && jaCurtiu) {
            curtidaRepository.findByUsuarioIdAndComentarioId(usuarioLogadoId, comentarioId)
                    .ifPresent(curtidaRepository::delete);
        }
        curtidaRepository.flush();
        return new CurtidaComentarioResponseDTO(comentarioId, curtidaRepository.countByComentarioId(comentarioId), curtir);
    }

    private ComentarioResponseDTO montar(Comentario c, Map<Long, Long> curtidas, Set<Long> curtidosPorMim,
                                         List<ComentarioResponseDTO> respostas) {
        Usuario autor = c.getAutor();
        return new ComentarioResponseDTO(
                c.getId(),
                c.getAvaliacao().getId(),
                c.getPai() == null ? null : c.getPai().getId(),
                autor.getId(),
                autor.getNomePublico(),
                autor.getNomeUsuario(),
                autor.getFotoUrl(),
                c.getTexto(),
                curtidas.getOrDefault(c.getId(), 0L),
                curtidosPorMim.contains(c.getId()),
                c.getCriadoEm(),
                c.getEditadoEm() != null,
                respostas);
    }

    private void validarAutoria(Comentario comentario, Long usuarioLogadoId, String acao) {
        if (usuarioLogadoId == null || !comentario.getAutor().getId().equals(usuarioLogadoId)) {
            throw new AcessoNegadoException("Você só pode " + acao + " os seus comentários.");
        }
    }

    private Comentario buscarComentario(Long id) {
        return comentarioRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Comentário não encontrado: " + id));
    }

    private Avaliacao buscarAvaliacao(Long id) {
        return avaliacaoRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Avaliação não encontrada: " + id));
    }

    private Usuario buscarUsuario(Long id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário não encontrado: " + id));
    }
}
