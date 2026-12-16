package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.AvaliacaoResponseDTO;
import br.edu.ifba.riffreview.dto.DeezerFaixaDTO;
import br.edu.ifba.riffreview.dto.ObraDetalheResponseDTO;
import br.edu.ifba.riffreview.dto.ObraManualRequestDTO;
import br.edu.ifba.riffreview.dto.ObraResponseDTO;
import br.edu.ifba.riffreview.entity.Artista;
import br.edu.ifba.riffreview.entity.Avaliacao;
import br.edu.ifba.riffreview.entity.Obra;
import br.edu.ifba.riffreview.entity.TipoObra;
import br.edu.ifba.riffreview.exception.RecursoNaoEncontradoException;
import br.edu.ifba.riffreview.exception.RegraNegocioException;
import br.edu.ifba.riffreview.mapper.AvaliacaoMapper;
import br.edu.ifba.riffreview.mapper.ObraMapper;
import br.edu.ifba.riffreview.repository.ArtistaRepository;
import br.edu.ifba.riffreview.repository.AvaliacaoRepository;
import br.edu.ifba.riffreview.repository.ObraRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Regras de negócio para consulta e cadastro de Obras (Músicas, Álbuns e Artistas avaliáveis). */
@Service
@RequiredArgsConstructor
public class ObraService implements ObraIService {

    /**
     * Valores que não são gênero de verdade: "Música" é o provisório de quem chegou sem gênero,
     * e "Artista" foi salvo por engano na importação de artistas do Deezer (já corrigido).
     */
    private static final java.util.Set<String> NAO_SAO_GENERO = java.util.Set.of("música", "artista");

    private final ObraRepository obraRepository;
    private final ArtistaRepository artistaRepository;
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
    public ObraDetalheResponseDTO findDetalheById(Long id, String ordem, int pagina, int tamanho) {
        Obra obra = buscarOuFalhar(id);
        ObraResponseDTO obraDto = obraMapper.toResponse(
                obra,
                avaliacaoRepository.calcularMediaPorObra(id),
                avaliacaoRepository.contarPorObra(id));

        Map<Integer, Long> distribuicao = new LinkedHashMap<>();
        for (int estrela = 5; estrela >= 1; estrela--) {
            distribuicao.put(estrela, 0L);
        }
        for (Object[] linha : avaliacaoRepository.contarPorNotaDaObra(id)) {
            if (linha[0] instanceof Integer nota && distribuicao.containsKey(nota)) {
                distribuicao.put(nota, (Long) linha[1]);
            }
        }

        // "Mais votadas": likes menos dislikes (a coluna curtidas não é mais atualizada)
        Pageable pageable = PageRequest.of(Math.max(0, pagina), Math.min(Math.max(tamanho, 1), 100));
        Page<Long> paginaBruta = avaliacaoRepository.buscarIdsDaObra(id, AvaliacaoService.maisVotadas(ordem), pageable);
        List<Avaliacao> avaliacoes = paginaBruta.isEmpty() ? List.of()
                : AvaliacaoService.ordenarComoOsIds(paginaBruta.getContent(),
                        avaliacaoRepository.carregarComDetalhes(paginaBruta.getContent()));
        List<AvaliacaoResponseDTO> avaliacoesDto = avaliacaoMapper.toResponseList(avaliacoes);

        List<DeezerFaixaDTO> faixas = (obra.getTipo() == TipoObra.ALBUM && obra.getDeezerId() != null)
                ? deezerService.buscarFaixasDoAlbum(obra.getDeezerId())
                : List.of();

        return new ObraDetalheResponseDTO(obraDto, distribuicao, faixas, avaliacoesDto,
                paginaBruta.getNumber(), paginaBruta.getTotalPages(), paginaBruta.hasNext());
    }

    @Override
    @Transactional
    public ObraResponseDTO cadastrarManual(ObraManualRequestDTO dto) {
        if (dto.tipo() == TipoObra.ARTISTA) {
            throw new RegraNegocioException("Escolha ÁLBUM ou MÚSICA para cadastrar uma obra.");
        }

        String nomeArtista = dto.artistaNome().trim();
        String generoLimpo = (dto.genero() == null || dto.genero().isBlank()) ? "Música" : dto.genero().trim();
        String capaLimpa = (dto.capaUrl() == null || dto.capaUrl().isBlank())
                ? "https://picsum.photos/seed/" + Math.abs(dto.titulo().hashCode()) + "/500/500"
                : dto.capaUrl().trim();

        Artista artista = artistaRepository.findFirstByNomeIgnoreCase(nomeArtista)
                .orElseGet(() -> {
                    Artista novoArtista = new Artista();
                    novoArtista.setNome(nomeArtista);
                    novoArtista.setGenero(generoLimpo);
                    novoArtista.setBiografia("Artista cadastrado na comunidade RiffReview.");
                    novoArtista.setFotoUrl(capaLimpa);
                    return artistaRepository.save(novoArtista);
                });

        Obra novaObra = new Obra();
        novaObra.setTitulo(dto.titulo().trim());
        novaObra.setTipo(dto.tipo());
        novaObra.setGenero(generoLimpo);
        novaObra.setAnoLancamento(dto.anoLancamento());
        novaObra.setCapaUrl(capaLimpa);
        novaObra.setTrechoAudioUrl("");
        novaObra.setArtista(artista);

        Obra salva = obraRepository.save(novaObra);
        return obraMapper.toResponse(salva, 0.0, 0L);
    }

    private Obra buscarOuFalhar(Long id) {
        return obraRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Obra não encontrada: " + id));
    }

    /**
     * Gêneros que aparecem nas obras e nos artistas, sem repetir (ignorando maiúsculas) e em ordem
     * alfabética do português. "Música" e "Artista" ficam de fora (ver NAO_SAO_GENERO).
     */
    @Override
    @Transactional(readOnly = true)
    public List<String> listarGeneros() {
        Map<String, String> unicos = new LinkedHashMap<>();
        java.util.stream.Stream.concat(obraRepository.listarGeneros().stream(), artistaRepository.listarGeneros().stream())
                .filter(g -> g != null && !g.isBlank())
                .map(String::trim)
                .filter(g -> !NAO_SAO_GENERO.contains(g.toLowerCase(java.util.Locale.ROOT)))
                .forEach(g -> unicos.putIfAbsent(g.toLowerCase(java.util.Locale.ROOT), g));
        java.text.Collator ordem = java.text.Collator.getInstance(java.util.Locale.of("pt", "BR"));
        return unicos.values().stream().sorted(ordem).toList();
    }
}
