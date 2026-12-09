package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.ArtistaDetalheResponseDTO;
import br.edu.ifba.riffreview.dto.ArtistaResponseDTO;
import br.edu.ifba.riffreview.dto.AvaliacaoResponseDTO;
import br.edu.ifba.riffreview.dto.ObraResponseDTO;
import br.edu.ifba.riffreview.entity.Artista;
import br.edu.ifba.riffreview.entity.TipoObra;
import br.edu.ifba.riffreview.exception.RecursoNaoEncontradoException;
import br.edu.ifba.riffreview.mapper.ArtistaMapper;
import br.edu.ifba.riffreview.mapper.AvaliacaoMapper;
import br.edu.ifba.riffreview.mapper.ObraMapper;
import br.edu.ifba.riffreview.repository.ArtistaRepository;
import br.edu.ifba.riffreview.repository.AvaliacaoRepository;
import br.edu.ifba.riffreview.repository.ObraRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Regras de negócio de Artista e montagem do Perfil do Artista
 * (Visão geral, Álbuns, Músicas e Avaliações).
 */
@Service
@RequiredArgsConstructor
public class ArtistaService implements ArtistaIService {

    private final ArtistaRepository artistaRepository;
    private final ObraRepository obraRepository;
    private final AvaliacaoRepository avaliacaoRepository;
    private final ArtistaMapper artistaMapper;
    private final ObraMapper obraMapper;
    private final AvaliacaoMapper avaliacaoMapper;

    @Override
    @Transactional(readOnly = true)
    public List<ArtistaResponseDTO> findAll() {
        return artistaRepository.findAll().stream()
                .map(artista -> artistaMapper.toResponse(
                        artista,
                        avaliacaoRepository.calcularMediaPorArtista(artista.getId()),
                        avaliacaoRepository.contarPorArtista(artista.getId())))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public ArtistaDetalheResponseDTO findDetalheById(Long id) {
        Artista artista = artistaRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Artista não encontrado: " + id));

        ArtistaResponseDTO artistaDto = artistaMapper.toResponse(
                artista,
                avaliacaoRepository.calcularMediaPorArtista(id),
                avaliacaoRepository.contarPorArtista(id));

        List<ObraResponseDTO> albuns = obraRepository.findByArtistaIdAndTipo(id, TipoObra.ALBUM).stream()
                .map(o -> obraMapper.toResponse(
                        o,
                        avaliacaoRepository.calcularMediaPorObra(o.getId()),
                        avaliacaoRepository.contarPorObra(o.getId())))
                .toList();

        List<ObraResponseDTO> musicas = obraRepository.findByArtistaIdAndTipo(id, TipoObra.MUSICA).stream()
                .map(o -> obraMapper.toResponse(
                        o,
                        avaliacaoRepository.calcularMediaPorObra(o.getId()),
                        avaliacaoRepository.contarPorObra(o.getId())))
                .toList();

        List<AvaliacaoResponseDTO> avaliacoes = avaliacaoMapper.toResponseList(
                avaliacaoRepository.findByObraArtistaIdOrderByCriadoEmDesc(id));

        return new ArtistaDetalheResponseDTO(artistaDto, albuns, musicas, avaliacoes);
    }
}
