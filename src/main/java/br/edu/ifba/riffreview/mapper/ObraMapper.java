package br.edu.ifba.riffreview.mapper;

import br.edu.ifba.riffreview.dto.ObraResponseDTO;
import br.edu.ifba.riffreview.entity.Obra;
import org.springframework.stereotype.Component;

/**
 * Conversão entre Entity Obra e ObraResponseDTO.
 */
@Component
public class ObraMapper {

    public ObraResponseDTO toResponse(Obra obra, Double notaMedia, Long totalAvaliacoes) {
        double mediaArredondada = notaMedia == null ? 0.0 : Math.round(notaMedia * 10.0) / 10.0;
        long total = totalAvaliacoes == null ? 0L : totalAvaliacoes;
        return new ObraResponseDTO(
                obra.getId(),
                obra.getTitulo(),
                obra.getTipo(),
                obra.getGenero(),
                obra.getAnoLancamento(),
                obra.getCapaUrl(),
                obra.getTrechoAudioUrl(),
                obra.getArtista().getId(),
                obra.getArtista().getNome(),
                mediaArredondada,
                total);
    }
}
