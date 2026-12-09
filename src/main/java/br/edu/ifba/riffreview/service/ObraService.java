package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.ObraResponseDTO;
import br.edu.ifba.riffreview.entity.Obra;
import br.edu.ifba.riffreview.exception.RecursoNaoEncontradoException;
import br.edu.ifba.riffreview.mapper.ObraMapper;
import br.edu.ifba.riffreview.repository.AvaliacaoRepository;
import br.edu.ifba.riffreview.repository.ObraRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Regras de negócio para consulta de Obras (Músicas, Álbuns e Artistas avaliáveis). */
@Service
@RequiredArgsConstructor
public class ObraService implements ObraIService {

    private final ObraRepository obraRepository;
    private final AvaliacaoRepository avaliacaoRepository;
    private final ObraMapper obraMapper;

    @Override
    @Transactional(readOnly = true)
    public List<ObraResponseDTO> findAll() {
        return obraRepository.findAll().stream()
                .map(o -> obraMapper.toResponse(
                        o,
                        avaliacaoRepository.calcularMediaPorObra(o.getId()),
                        avaliacaoRepository.contarPorObra(o.getId())))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public ObraResponseDTO findById(Long id) {
        Obra obra = obraRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Obra não encontrada: " + id));
        return obraMapper.toResponse(
                obra,
                avaliacaoRepository.calcularMediaPorObra(id),
                avaliacaoRepository.contarPorObra(id));
    }
}
