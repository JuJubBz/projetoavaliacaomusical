package br.edu.ifba.riffreview.mapper;

import br.edu.ifba.riffreview.dto.AvaliacaoResponseDTO;
import br.edu.ifba.riffreview.entity.Avaliacao;
import br.edu.ifba.riffreview.entity.TipoVoto;
import br.edu.ifba.riffreview.repository.ComentarioRepository;
import br.edu.ifba.riffreview.repository.VotoAvaliacaoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

/**
 * Conversão entre Entity Avaliacao e AvaliacaoResponseDTO (Card do feed).
 * Também preenche o placar de votos e o total de comentários. Para uma lista,
 * faz só duas consultas a mais (uma de votos e uma de comentários), não uma por card.
 */
@Component
@RequiredArgsConstructor
public class AvaliacaoMapper {

    private final VotoAvaliacaoRepository votoRepository;
    private final ComentarioRepository comentarioRepository;

    public AvaliacaoResponseDTO toResponse(Avaliacao avaliacao) {
        return toResponseList(List.of(avaliacao)).get(0);
    }

    public List<AvaliacaoResponseDTO> toResponseList(List<Avaliacao> avaliacoes) {
        if (avaliacoes.isEmpty()) return List.of();
        List<Long> ids = avaliacoes.stream().map(Avaliacao::getId).toList();
        Map<Long, Map<TipoVoto, Long>> votos = votoRepository.contarPorAvaliacao(ids);
        Map<Long, Long> comentarios = comentarioRepository.contarPorAvaliacao(ids);
        return avaliacoes.stream()
                .map(a -> montar(a, votos.getOrDefault(a.getId(), Map.of()), comentarios.getOrDefault(a.getId(), 0L)))
                .toList();
    }

    private AvaliacaoResponseDTO montar(Avaliacao avaliacao, Map<TipoVoto, Long> votos, long totalComentarios) {
        return new AvaliacaoResponseDTO(
                avaliacao.getId(),
                avaliacao.getNota(),
                avaliacao.getTexto(),
                avaliacao.getCurtidas(),
                avaliacao.getCriadoEm(),
                avaliacao.getAutor().getId(),
                avaliacao.getAutor().getNomePublico(),
                avaliacao.getObra().getId(),
                avaliacao.getObra().getTitulo(),
                avaliacao.getObra().getTipo(),
                avaliacao.getObra().getGenero(),
                avaliacao.getObra().getCapaUrl(),
                avaliacao.getObra().getTrechoAudioUrl(),
                avaliacao.getObra().getArtista().getId(),
                avaliacao.getObra().getArtista().getNome(),
                votos.getOrDefault(TipoVoto.UTIL, 0L),
                votos.getOrDefault(TipoVoto.NAO_UTIL, 0L),
                votos.getOrDefault(TipoVoto.CONCORDO, 0L),
                votos.getOrDefault(TipoVoto.DISCORDO, 0L),
                totalComentarios,
                avaliacao.getImagemUrl(),
                avaliacao.getAutor().getNomeUsuario(),
                avaliacao.getAutor().getFotoUrl());
    }
}
