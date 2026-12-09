package br.edu.ifba.riffreview.mapper;

import br.edu.ifba.riffreview.dto.ArtistaResponseDTO;
import br.edu.ifba.riffreview.entity.Artista;
import org.springframework.stereotype.Component;

/**
 * Conversão entre Entity Artista e ArtistaResponseDTO.
 */
@Component
public class ArtistaMapper {

    public ArtistaResponseDTO toResponse(Artista artista, Double notaMedia, Long totalAvaliacoes) {
        double mediaArredondada = notaMedia == null ? 0.0 : Math.round(notaMedia * 10.0) / 10.0;
        long total = totalAvaliacoes == null ? 0L : totalAvaliacoes;
        return new ArtistaResponseDTO(
                artista.getId(),
                artista.getNome(),
                artista.getGenero(),
                artista.getBiografia(),
                artista.getFotoUrl(),
                mediaArredondada,
                total);
    }
}
