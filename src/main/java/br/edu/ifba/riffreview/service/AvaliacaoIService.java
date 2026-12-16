package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.AvaliacaoRequestDTO;
import br.edu.ifba.riffreview.dto.AvaliacaoResponseDTO;
import br.edu.ifba.riffreview.dto.AvaliacaoUpdateRequestDTO;
import br.edu.ifba.riffreview.entity.TipoObra;
import org.springframework.data.domain.Page;

import java.util.List;

/** Contrato da camada de regras de negócio de Avaliações (Cards). */
public interface AvaliacaoIService {

    /** termo: busca por título, artista ou texto, com os resultados diretamente relacionados primeiro. */
    Page<AvaliacaoResponseDTO> listar(TipoObra tipo, String genero, Integer notaMin, String ordem,
                                      String termo, int pagina, int tamanho);

    AvaliacaoResponseDTO findById(Long id);

    Page<AvaliacaoResponseDTO> findByAutorId(Long autorId, int pagina, int tamanho);

    Page<AvaliacaoResponseDTO> findByObraId(Long obraId, int pagina, int tamanho, String ordem);

    Page<AvaliacaoResponseDTO> findByArtistaId(Long artistaId, int pagina, int tamanho);

    AvaliacaoResponseDTO save(AvaliacaoRequestDTO dto, Long autorId);

    AvaliacaoResponseDTO update(AvaliacaoUpdateRequestDTO dto, Long autorIdSolicitante);

    AvaliacaoResponseDTO curtir(Long id);

    void delete(Long id, Long autorIdSolicitante);
}
