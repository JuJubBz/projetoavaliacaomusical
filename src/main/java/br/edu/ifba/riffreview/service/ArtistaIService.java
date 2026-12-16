package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.ArtistaDetalheResponseDTO;
import br.edu.ifba.riffreview.dto.ArtistaResponseDTO;

import java.util.List;

/** Contrato da camada de regras de negócio de Artista. */
public interface ArtistaIService {

    List<ArtistaResponseDTO> findAll();

    ArtistaDetalheResponseDTO findDetalheById(Long id, int pagina, int tamanho);
}
