package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.AvaliacaoRequestDTO;
import br.edu.ifba.riffreview.dto.AvaliacaoResponseDTO;
import br.edu.ifba.riffreview.dto.AvaliacaoUpdateRequestDTO;
import br.edu.ifba.riffreview.entity.TipoObra;

import java.util.List;

/** Contrato da camada de regras de negócio de Avaliações (Cards). */
public interface AvaliacaoIService {

    List<AvaliacaoResponseDTO> listar(TipoObra tipo, String genero, Integer notaMin, String ordem);

    AvaliacaoResponseDTO findById(Long id);

    List<AvaliacaoResponseDTO> findByAutorId(Long autorId);

    List<AvaliacaoResponseDTO> findByObraId(Long obraId);

    AvaliacaoResponseDTO save(AvaliacaoRequestDTO dto, Long autorId);

    AvaliacaoResponseDTO update(AvaliacaoUpdateRequestDTO dto, Long autorIdSolicitante);

    AvaliacaoResponseDTO curtir(Long id);

    void delete(Long id, Long autorIdSolicitante);
}
