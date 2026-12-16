package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.exception.RegraNegocioException;
import br.edu.ifba.riffreview.dto.MeuVotoDTO;
import br.edu.ifba.riffreview.dto.VotosResponseDTO;
import br.edu.ifba.riffreview.entity.Avaliacao;
import br.edu.ifba.riffreview.entity.GrupoVoto;
import br.edu.ifba.riffreview.entity.TipoVoto;
import br.edu.ifba.riffreview.entity.Usuario;
import br.edu.ifba.riffreview.entity.VotoAvaliacao;
import br.edu.ifba.riffreview.exception.RecursoNaoEncontradoException;
import br.edu.ifba.riffreview.repository.AvaliacaoRepository;
import br.edu.ifba.riffreview.repository.UsuarioRepository;
import br.edu.ifba.riffreview.repository.VotoAvaliacaoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

/**
 * RF19 (Útil / Não útil) e RF20 (Concordo / Discordo).
 * Um voto por grupo: votar "Não útil" depois de "Útil" troca o voto, não soma dois.
 */
@Service
@RequiredArgsConstructor
public class VotoService implements VotoIService {

    private final VotoAvaliacaoRepository votoRepository;
    private final AvaliacaoRepository avaliacaoRepository;
    private final UsuarioRepository usuarioRepository;

    @Override
    @Transactional
    public VotosResponseDTO votar(Long avaliacaoId, TipoVoto tipo, Long usuarioLogadoId) {
        // Concordo/Discordo saíram da interface: sobraram só like e dislike. Os votos antigos ficam no banco.
        if (tipo == null || tipo.getGrupo() != GrupoVoto.UTILIDADE) {
            throw new RegraNegocioException("Só dá para votar com like ou dislike.");
        }
        Avaliacao avaliacao = buscarAvaliacao(avaliacaoId);
        VotoAvaliacao voto = votoRepository
                .findByUsuarioIdAndAvaliacaoIdAndGrupo(usuarioLogadoId, avaliacaoId, tipo.getGrupo())
                .orElse(null);
        if (voto == null) {
            voto = new VotoAvaliacao(buscarUsuario(usuarioLogadoId), avaliacao, tipo);
        } else {
            voto.definirTipo(tipo);
        }
        votoRepository.save(voto);
        return placar(avaliacaoId, usuarioLogadoId);
    }

    @Override
    @Transactional
    public VotosResponseDTO removerVoto(Long avaliacaoId, GrupoVoto grupo, Long usuarioLogadoId) {
        buscarAvaliacao(avaliacaoId);
        votoRepository.findByUsuarioIdAndAvaliacaoIdAndGrupo(usuarioLogadoId, avaliacaoId, grupo)
                .ifPresent(votoRepository::delete);
        votoRepository.flush();
        return placar(avaliacaoId, usuarioLogadoId);
    }

    @Override
    @Transactional(readOnly = true)
    public VotosResponseDTO placar(Long avaliacaoId, Long usuarioLogadoId) {
        buscarAvaliacao(avaliacaoId);
        Map<TipoVoto, Long> votos = votoRepository.contarPorAvaliacao(List.of(avaliacaoId)).getOrDefault(avaliacaoId, Map.of());
        TipoVoto meuUtil = null;
        TipoVoto meuConcordo = null;
        if (usuarioLogadoId != null) {
            for (VotoAvaliacao v : votoRepository.findByUsuarioIdAndAvaliacaoId(usuarioLogadoId, avaliacaoId)) {
                if (v.getGrupo() == GrupoVoto.UTILIDADE) meuUtil = v.getTipo();
                else meuConcordo = v.getTipo();
            }
        }
        return new VotosResponseDTO(
                avaliacaoId,
                votos.getOrDefault(TipoVoto.UTIL, 0L),
                votos.getOrDefault(TipoVoto.NAO_UTIL, 0L),
                votos.getOrDefault(TipoVoto.CONCORDO, 0L),
                votos.getOrDefault(TipoVoto.DISCORDO, 0L),
                meuUtil,
                meuConcordo);
    }

    @Override
    @Transactional(readOnly = true)
    public List<MeuVotoDTO> meusVotos(Long usuarioLogadoId) {
        return votoRepository.listarVotosDoUsuario(usuarioLogadoId).stream()
                .map(linha -> new MeuVotoDTO((Long) linha[0], (TipoVoto) linha[1]))
                .toList();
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
