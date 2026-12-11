package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.ArtistaResponseDTO;
import br.edu.ifba.riffreview.dto.DeezerFaixaDTO;
import br.edu.ifba.riffreview.dto.DeezerItemDTO;
import br.edu.ifba.riffreview.dto.ObraResponseDTO;
import br.edu.ifba.riffreview.entity.Obra;
import br.edu.ifba.riffreview.entity.TipoObra;

import java.util.List;

/** Contrato de integração com a API pública do Deezer. */
public interface DeezerIService {

    List<DeezerItemDTO> buscar(String termo, TipoObra tipo);

    ObraResponseDTO importarObra(DeezerItemDTO item);

    ArtistaResponseDTO importarArtista(DeezerItemDTO item);

    void enriquecerObraExistente(Obra obra);

    List<DeezerFaixaDTO> buscarFaixasDoAlbum(Long deezerAlbumId);
}
