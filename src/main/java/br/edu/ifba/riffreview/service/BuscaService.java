package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.ArtistaResponseDTO;
import br.edu.ifba.riffreview.dto.BuscaResponseDTO;
import br.edu.ifba.riffreview.dto.ObraResponseDTO;
import br.edu.ifba.riffreview.dto.UsuarioPublicoDTO;
import br.edu.ifba.riffreview.mapper.ArtistaMapper;
import br.edu.ifba.riffreview.mapper.ObraMapper;
import br.edu.ifba.riffreview.mapper.UsuarioMapper;
import br.edu.ifba.riffreview.repository.ArtistaRepository;
import br.edu.ifba.riffreview.repository.AvaliacaoRepository;
import br.edu.ifba.riffreview.repository.ObraRepository;
import br.edu.ifba.riffreview.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Serviço de busca unificada para a barra do topo do RiffReview.
 */
@Service
@RequiredArgsConstructor
public class BuscaService implements BuscaIService {

    private final UsuarioRepository usuarioRepository;
    private final ArtistaRepository artistaRepository;
    private final ObraRepository obraRepository;
    private final AvaliacaoRepository avaliacaoRepository;
    private final UsuarioMapper usuarioMapper;
    private final ArtistaMapper artistaMapper;
    private final ObraMapper obraMapper;

    @Override
    @Transactional(readOnly = true)
    public BuscaResponseDTO buscar(String termo) {
        String q = termo == null ? "" : termo.trim();
        if (q.isEmpty()) {
            return new BuscaResponseDTO(List.of(), List.of(), List.of());
        }

        // Procura pelo nome público e pelo @, para a busca não revelar o nome do cadastro de quem usa outro nome
        String qMinusculo = q.toLowerCase();
        String qSemArroba = qMinusculo.startsWith("@") ? qMinusculo.substring(1) : qMinusculo;
        List<UsuarioPublicoDTO> usuarios = usuarioMapper.toPublicoList(
                usuarioRepository.buscarCandidatos(qSemArroba)
                        .stream()
                        .filter(u -> (u.getNomePublico() != null && u.getNomePublico().toLowerCase().contains(qMinusculo))
                                || (u.getNomeUsuario() != null && u.getNomeUsuario().contains(qSemArroba)))
                        .toList());

        List<ArtistaResponseDTO> artistas = artistaRepository
                .findByNomeContainingIgnoreCaseOrGeneroContainingIgnoreCase(q, q)
                .stream()
                .map(a -> artistaMapper.toResponse(
                        a,
                        avaliacaoRepository.calcularMediaPorArtista(a.getId()),
                        avaliacaoRepository.contarPorArtista(a.getId())))
                .toList();

        List<ObraResponseDTO> obras = obraRepository
                .findByTituloContainingIgnoreCaseOrGeneroContainingIgnoreCase(q, q)
                .stream()
                .map(o -> obraMapper.toResponse(
                        o,
                        avaliacaoRepository.calcularMediaPorObra(o.getId()),
                        avaliacaoRepository.contarPorObra(o.getId())))
                .toList();

        return new BuscaResponseDTO(usuarios, artistas, obras);
    }
}
