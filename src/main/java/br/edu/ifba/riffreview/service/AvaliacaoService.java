package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.AvaliacaoRequestDTO;
import br.edu.ifba.riffreview.dto.AvaliacaoResponseDTO;
import br.edu.ifba.riffreview.dto.AvaliacaoUpdateRequestDTO;
import br.edu.ifba.riffreview.entity.Avaliacao;
import br.edu.ifba.riffreview.entity.Obra;
import br.edu.ifba.riffreview.entity.TipoObra;
import br.edu.ifba.riffreview.entity.Usuario;
import br.edu.ifba.riffreview.exception.RecursoNaoEncontradoException;
import br.edu.ifba.riffreview.exception.AcessoNegadoException;
import br.edu.ifba.riffreview.mapper.AvaliacaoMapper;
import br.edu.ifba.riffreview.repository.AvaliacaoRepository;
import br.edu.ifba.riffreview.repository.ObraRepository;
import br.edu.ifba.riffreview.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;

/**
 * Regras de negócio das Avaliações (Cards do Início, Explorar, Card Aberto e Perfil).
 */
@Service
@RequiredArgsConstructor
public class AvaliacaoService implements AvaliacaoIService {

    private final AvaliacaoRepository avaliacaoRepository;
    private final UsuarioRepository usuarioRepository;
    private final ObraRepository obraRepository;
    private final AvaliacaoMapper avaliacaoMapper;
    private final ImagemIService imagemService;

    @Override
    @Transactional(readOnly = true)
    public Page<AvaliacaoResponseDTO> listar(TipoObra tipo, String genero, Integer notaMin, String ordem,
                                             String termo, int pagina, int tamanho) {
        // Sem null nos parâmetros: o Postgres não consegue descobrir o tipo de um parâmetro nulo
        String generoLimpo = normalizar(genero);
        String termoLimpo = normalizar(termo);
        Pageable pageable = PageRequest.of(Math.max(0, pagina), limitarTamanho(tamanho));
        Page<Long> ids = avaliacaoRepository.buscarIdsFiltrados(
                tipo == null ? "" : tipo.name(),
                generoLimpo,
                "%" + escaparLike(generoLimpo) + "%",
                notaMin == null ? 0 : notaMin,
                termoLimpo,
                "%" + escaparLike(termoLimpo) + "%",
                escaparLike(termoLimpo) + "%",
                maisVotadas(ordem),
                pageable);
        return carregarNaOrdem(ids, pageable);
    }

    @Override
    @Transactional(readOnly = true)
    public AvaliacaoResponseDTO findById(Long id) {
        return avaliacaoMapper.toResponse(buscarOuFalhar(id));
    }

    @Override
    @Transactional(readOnly = true)
    public Page<AvaliacaoResponseDTO> findByAutorId(Long autorId, int pagina, int tamanho) {
        Pageable pageable = pageableRecente(pagina, tamanho);
        return mapearPagina(avaliacaoRepository.findByAutorId(autorId, pageable), pageable);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<AvaliacaoResponseDTO> findByObraId(Long obraId, int pagina, int tamanho, String ordem) {
        Pageable pageable = PageRequest.of(Math.max(0, pagina), limitarTamanho(tamanho));
        return carregarNaOrdem(avaliacaoRepository.buscarIdsDaObra(obraId, maisVotadas(ordem), pageable), pageable);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<AvaliacaoResponseDTO> findByArtistaId(Long artistaId, int pagina, int tamanho) {
        Pageable pageable = pageableRecente(pagina, tamanho);
        return mapearPagina(avaliacaoRepository.findByObraArtistaId(artistaId, pageable), pageable);
    }

    @Override
    @Transactional
    public AvaliacaoResponseDTO save(AvaliacaoRequestDTO dto, Long autorId) {
        Usuario autor = usuarioRepository.findById(autorId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Autor não encontrado: " + autorId));
        Obra obra = obraRepository.findById(dto.obraId())
                .orElseThrow(() -> new RecursoNaoEncontradoException("Obra não encontrada: " + dto.obraId()));

        Avaliacao nova = new Avaliacao();
        nova.setAutor(autor);
        nova.setObra(obra);
        nova.setNota(dto.nota());
        nova.setTexto(dto.texto().trim());
        nova.setImagemUrl(ImagemService.validarUrl(dto.imagemUrl()));
        nova.setCurtidas(0);
        nova.setCriadoEm(LocalDateTime.now());

        return avaliacaoMapper.toResponse(avaliacaoRepository.save(nova));
    }

    @Override
    @Transactional
    public AvaliacaoResponseDTO update(AvaliacaoUpdateRequestDTO dto, Long autorIdSolicitante) {
        Avaliacao existente = buscarOuFalhar(dto.id());
        validarAutoria(existente, autorIdSolicitante, "editar");
        existente.setNota(dto.nota());
        existente.setTexto(dto.texto().trim());
        // null = o front não mexeu na imagem; "" = voltou para a capa da obra
        if (dto.imagemUrl() != null) {
            String antiga = existente.getImagemUrl();
            String nova = ImagemService.validarUrl(dto.imagemUrl());
            existente.setImagemUrl(nova);
            if (antiga != null && !antiga.equals(nova)) {
                imagemService.apagarSeForDoUsuario(antiga, autorIdSolicitante);
            }
        }
        return avaliacaoMapper.toResponse(avaliacaoRepository.save(existente));
    }

    @Override
    @Transactional
    public AvaliacaoResponseDTO curtir(Long id) {
        Avaliacao existente = buscarOuFalhar(id);
        existente.setCurtidas(existente.getCurtidas() + 1);
        return avaliacaoMapper.toResponse(avaliacaoRepository.save(existente));
    }

    @Override
    @Transactional
    public void delete(Long id, Long autorIdSolicitante) {
        Avaliacao existente = buscarOuFalhar(id);
        validarAutoria(existente, autorIdSolicitante, "excluir");
        String imagem = existente.getImagemUrl();
        avaliacaoRepository.delete(existente);
        imagemService.apagarSeForDoUsuario(imagem, autorIdSolicitante);
    }

    /** O id do solicitante vem do token JWT, então não pode ser nulo nem ser de outra pessoa. */
    private void validarAutoria(Avaliacao avaliacao, Long autorIdSolicitante, String acao) {
        if (autorIdSolicitante == null || !avaliacao.getAutor().getId().equals(autorIdSolicitante)) {
            throw new AcessoNegadoException("Você só pode " + acao + " avaliações publicadas por você.");
        }
    }

    private Avaliacao buscarOuFalhar(Long id) {
        return avaliacaoRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Avaliação não encontrada: " + id));
    }

    private static int limitarTamanho(int tamanho) {
        return Math.min(Math.max(tamanho, 1), 100);
    }

    private static Pageable pageableRecente(int pagina, int tamanho) {
        return PageRequest.of(Math.max(0, pagina), limitarTamanho(tamanho),
                Sort.by(Sort.Direction.DESC, "criadoEm", "id"));
    }

    /** Busca as avaliações dos ids e devolve na mesma ordem que a consulta decidiu. */
    private Page<AvaliacaoResponseDTO> carregarNaOrdem(Page<Long> ids, Pageable pageable) {
        List<Avaliacao> avaliacoes = ordenarComoOsIds(ids.getContent(),
                ids.isEmpty() ? List.of() : avaliacaoRepository.carregarComDetalhes(ids.getContent()));
        return new PageImpl<>(avaliacaoMapper.toResponseList(avaliacoes), pageable, ids.getTotalElements());
    }

    static List<Avaliacao> ordenarComoOsIds(List<Long> ids, List<Avaliacao> avaliacoes) {
        Map<Long, Avaliacao> porId = new HashMap<>();
        avaliacoes.forEach(a -> porId.put(a.getId(), a));
        return ids.stream().map(porId::get).filter(Objects::nonNull).toList();
    }

    static int maisVotadas(String ordem) {
        return "mais_votadas".equalsIgnoreCase(ordem) ? 1 : 0;
    }

    static String normalizar(String texto) {
        return texto == null ? "" : texto.trim().toLowerCase(Locale.ROOT);
    }

    /** % e _ digitados na busca valem como texto, não como curinga do LIKE. */
    static String escaparLike(String texto) {
        return texto.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }

    private Page<AvaliacaoResponseDTO> mapearPagina(Page<Avaliacao> pagina, Pageable pageable) {
        return new PageImpl<>(avaliacaoMapper.toResponseList(pagina.getContent()), pageable, pagina.getTotalElements());
    }
}
