package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.ObraDetalheResponseDTO;
import br.edu.ifba.riffreview.dto.ObraManualRequestDTO;
import br.edu.ifba.riffreview.dto.ObraResponseDTO;

import java.util.List;

/** Contrato da camada de regras de negócio de Obras musicais. */
public interface ObraIService {

    List<ObraResponseDTO> findAll();

    ObraResponseDTO findById(Long id);

    ObraDetalheResponseDTO findDetalheById(Long id, String ordem, int pagina, int tamanho);

    ObraResponseDTO cadastrarManual(ObraManualRequestDTO dto);

    /** Gêneros cadastrados (obras e artistas), sem repetir e em ordem alfabética. */
    List<String> listarGeneros();
}
