package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.AvaliacaoResponseDTO;
import br.edu.ifba.riffreview.dto.DeezerFaixaDTO;
import br.edu.ifba.riffreview.dto.ObraDetalheResponseDTO;
import br.edu.ifba.riffreview.dto.ObraResponseDTO;
import br.edu.ifba.riffreview.entity.Avaliacao;
import br.edu.ifba.riffreview.entity.Obra;
import br.edu.ifba.riffreview.entity.TipoObra;
import br.edu.ifba.riffreview.exception.RecursoNaoEncontradoException;
import br.edu.ifba.riffreview.mapper.AvaliacaoMapper;
import br.edu.ifba.riffreview.mapper.ObraMapper;
import br.edu.ifba.riffreview.repository.AvaliacaoRepository;
import br.edu.ifba.riffreview.repository.ObraRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Regras de negócio para consulta de Obras (Músicas, Álbuns e Artistas avaliáveis). */
@Service
@RequiredArgsConstructor
public class ObraService implements ObraIService {

    private final ObraRepository obraRepository;
    private final AvaliacaoRepository avaliacaoRepository;
    private final ObraMapper obraMapper;
    private final AvaliacaoMapper avaliacaoMapper;
    private final DeezerIService deezerService;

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
        Obra obra = buscarOuFalhar(id);
        return obraMapper.toResponse(
                obra,
                avaliacaoRepository.calcularMediaPorObra(id),
                avaliacaoRepository.contarPorObra(id));
    }

    @Override
    @Transactional(readOnly = true)
    public ObraDetalheResponseDTO findDetalheById(Long id, String ordem) {
        Obra obra = buscarOuFalhar(id);
        ObraResponseDTO obraDto = obraMapper.toResponse(
                obra,
                avaliacaoRepository.calcularMediaPorObra(id),
                avaliacaoRepository.contarPorObra(id));

        List<Avaliacao> listaBruta = avaliacaoRepository.findByObraIdOrderByCriadoEmDesc(id);

        // Distribuição das notas de 5 até 1 estrela (RF30)
        Map<Integer, Long> distribuicao = new LinkedHashMap<>();
        for (int estrela = 5; estrela >= 1; estrela--) {
            final int alvo = estrela;
            long qtd = listaBruta.stream().filter(a -> a.getNota() != null && a.getNota() == alvo).count();
            distribuicao.put(estrela, qtd);
        }

        // Ordenação das avaliações recebidas
        List<Avaliacao> listaOrdenada = "mais_votadas".equalsIgnoreCase(ordem)
                ? listaBruta.stream()
                        .sorted(Comparator.comparing(Avaliacao::getCurtidas, Comparator.nullsFirst(Comparator.reverseOrder()))
                                .thenComparing(Avaliacao::getCriadoEm, Comparator.nullsFirst(Comparator.reverseOrder())))
                        .toList()
                : listaBruta;

        List<AvaliacaoResponseDTO> avaliacoesDto = avaliacaoMapper.toResponseList(listaOrdenada);

        // Lista de faixas quando for ÁLBUM com deezerId vinculado
        List<DeezerFaixaDTO> faixas = (obra.getTipo() == TipoObra.ALBUM && obra.getDeezerId() != null)
                ? deezerService.buscarFaixasDoAlbum(obra.getDeezerId())
                : List.of();

        return new ObraDetalheResponseDTO(obraDto, distribuicao, faixas, avaliacoesDto);
    }

    private Obra buscarOuFalhar(Long id) {
        return obraRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Obra não encontrada: " + id));
    }
}
