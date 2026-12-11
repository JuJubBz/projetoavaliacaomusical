package br.edu.ifba.riffreview.mapper;

import br.edu.ifba.riffreview.dto.AvaliacaoResponseDTO;
import br.edu.ifba.riffreview.entity.Avaliacao;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Conversão entre Entity Avaliacao e AvaliacaoResponseDTO (Card do feed).
 */
@Component
public class AvaliacaoMapper {

    public AvaliacaoResponseDTO toResponse(Avaliacao avaliacao) {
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
                avaliacao.getObra().getArtista().getNome());
    }

    public List<AvaliacaoResponseDTO> toResponseList(List<Avaliacao> avaliacoes) {
        return avaliacoes.stream().map(this::toResponse).toList();
    }
}
