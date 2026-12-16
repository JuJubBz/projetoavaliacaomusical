package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.ArtistaResponseDTO;
import br.edu.ifba.riffreview.dto.DeezerFaixaDTO;
import br.edu.ifba.riffreview.dto.DeezerItemDTO;
import br.edu.ifba.riffreview.dto.ObraResponseDTO;
import br.edu.ifba.riffreview.entity.Artista;
import br.edu.ifba.riffreview.entity.Obra;
import br.edu.ifba.riffreview.entity.TipoObra;
import br.edu.ifba.riffreview.exception.RegraNegocioException;
import br.edu.ifba.riffreview.mapper.ArtistaMapper;
import br.edu.ifba.riffreview.mapper.ObraMapper;
import br.edu.ifba.riffreview.repository.ArtistaRepository;
import br.edu.ifba.riffreview.repository.AvaliacaoRepository;
import br.edu.ifba.riffreview.repository.ObraRepository;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Integração server-side com a API pública do Deezer (https://api.deezer.com).
 * Evita bloqueios de CORS no navegador e converte resultados do Deezer
 * em entidades locais Artista e Obra sob demanda.
 */
@Service
@RequiredArgsConstructor
public class DeezerService implements DeezerIService {

    private static final Logger log = LoggerFactory.getLogger(DeezerService.class);
    private static final String DEEZER_BASE_URL = "https://api.deezer.com";

    private final ArtistaRepository artistaRepository;
    private final ObraRepository obraRepository;
    private final AvaliacaoRepository avaliacaoRepository;
    private final ArtistaMapper artistaMapper;
    private final ObraMapper obraMapper;

    private final RestClient restClient = RestClient.builder()
            .baseUrl(DEEZER_BASE_URL)
            .build();

    @Override
    public List<DeezerItemDTO> buscar(String termo, TipoObra tipo) {
        String q = termo == null ? "" : termo.trim();
        if (q.isEmpty()) {
            return List.of();
        }

        if (tipo == TipoObra.MUSICA) {
            return buscarMusicas(q, 12);
        }
        if (tipo == TipoObra.ALBUM) {
            return buscarAlbuns(q, 12);
        }
        if (tipo == TipoObra.ARTISTA) {
            return buscarArtistas(q, 12);
        }

        List<DeezerItemDTO> combinados = new ArrayList<>();
        combinados.addAll(buscarMusicas(q, 6));
        combinados.addAll(buscarAlbuns(q, 4));
        combinados.addAll(buscarArtistas(q, 3));
        return combinados;
    }

    @Override
    @Transactional
    public ObraResponseDTO importarObra(DeezerItemDTO item) {
        if (item == null || item.deezerId() == null || item.tipo() == null) {
            throw new RegraNegocioException("Dados inválidos da obra do Deezer para importação.");
        }

        Optional<Obra> existente = obraRepository.findByDeezerIdAndTipo(item.deezerId(), item.tipo());
        if (existente.isPresent()) {
            Obra obra = existente.get();
            if (isBlank(obra.getTrechoAudioUrl())) {
                preencherDetalhesDeezer(obra);
                obra = obraRepository.save(obra);
            }
            return obraMapper.toResponse(
                    obra,
                    avaliacaoRepository.calcularMediaPorObra(obra.getId()),
                    avaliacaoRepository.contarPorObra(obra.getId()));
        }

        String generoDoItem = generoReal(item.genero());
        Artista artista = obterOuCriarArtista(
                item.deezerArtistaId(),
                item.artistaNome(),
                item.artistaFotoUrl(),
                generoDoItem);

        Obra novaObra = new Obra();
        novaObra.setDeezerId(item.deezerId());
        novaObra.setTitulo(firstNonBlank(item.titulo(), artista.getNome()));
        novaObra.setTipo(item.tipo());
        novaObra.setGenero(firstNonBlank(generoDoItem, artista.getGenero(), "Música"));
        novaObra.setAnoLancamento(item.anoLancamento());
        novaObra.setCapaUrl(firstNonBlank(item.capaUrl(), artista.getFotoUrl()));
        novaObra.setTrechoAudioUrl(item.trechoAudioUrl() == null ? "" : item.trechoAudioUrl());
        novaObra.setArtista(artista);

        preencherDetalhesDeezer(novaObra);

        if ("Música".equalsIgnoreCase(artista.getGenero()) && !isBlank(novaObra.getGenero())
                && !"Música".equalsIgnoreCase(novaObra.getGenero())) {
            artista.setGenero(novaObra.getGenero());
            artistaRepository.save(artista);
        }

        Obra salva = obraRepository.save(novaObra);
        return obraMapper.toResponse(
                salva,
                avaliacaoRepository.calcularMediaPorObra(salva.getId()),
                avaliacaoRepository.contarPorObra(salva.getId()));
    }

    @Override
    @Transactional
    public ArtistaResponseDTO importarArtista(DeezerItemDTO item) {
        if (item == null) {
            throw new RegraNegocioException("Dados inválidos do artista do Deezer.");
        }
        Long dId = item.deezerArtistaId() != null ? item.deezerArtistaId() : item.deezerId();
        String nome = firstNonBlank(item.artistaNome(), item.titulo());
        String foto = firstNonBlank(item.artistaFotoUrl(), item.capaUrl());

        Artista artista = obterOuCriarArtista(dId, nome, foto, generoReal(item.genero()));
        return artistaMapper.toResponse(
                artista,
                avaliacaoRepository.calcularMediaPorArtista(artista.getId()),
                avaliacaoRepository.contarPorArtista(artista.getId()));
    }

    @Override
    @Transactional
    public void enriquecerObraExistente(Obra obra) {
        if (obra == null || obra.getArtista() == null) {
            return;
        }
        try {
            String query = obra.getTitulo() + " " + obra.getArtista().getNome();
            if (obra.getTipo() == TipoObra.ALBUM) {
                List<DeezerItemDTO> resultados = buscarAlbuns(query, 1);
                if (!resultados.isEmpty()) {
                    DeezerItemDTO match = resultados.getFirst();
                    obra.setDeezerId(match.deezerId());
                    if (!isBlank(match.capaUrl())) {
                        obra.setCapaUrl(match.capaUrl());
                    }
                    atualizarFotoArtista(obra.getArtista(), match.deezerArtistaId(), match.artistaFotoUrl());
                    preencherDetalhesDeezer(obra);
                    obraRepository.save(obra);
                }
            } else if (obra.getTipo() == TipoObra.MUSICA) {
                List<DeezerItemDTO> resultados = buscarMusicas(query, 1);
                if (!resultados.isEmpty()) {
                    DeezerItemDTO match = resultados.getFirst();
                    obra.setDeezerId(match.deezerId());
                    if (!isBlank(match.capaUrl())) {
                        obra.setCapaUrl(match.capaUrl());
                    }
                    if (!isBlank(match.trechoAudioUrl())) {
                        obra.setTrechoAudioUrl(match.trechoAudioUrl());
                    }
                    atualizarFotoArtista(obra.getArtista(), match.deezerArtistaId(), match.artistaFotoUrl());
                    obraRepository.save(obra);
                }
            }
        } catch (Exception ex) {
            log.warn("Não foi possível enriquecer '{}' via Deezer (mantendo dados locais): {}",
                    obra.getTitulo(), ex.getMessage());
        }
    }

    @Override
    public List<DeezerFaixaDTO> buscarFaixasDoAlbum(Long deezerAlbumId) {
        if (deezerAlbumId == null) {
            return List.of();
        }
        try {
            DzAlbumDetalhe detalhe = restClient.get()
                    .uri("/album/{id}", deezerAlbumId)
                    .retrieve()
                    .body(DzAlbumDetalhe.class);

            if (detalhe == null || detalhe.tracks() == null || detalhe.tracks().data() == null) {
                return List.of();
            }

            AtomicInteger contador = new AtomicInteger(1);
            return detalhe.tracks().data().stream()
                    .map(t -> {
                        int pos = (t.trackPosition() != null && t.trackPosition() > 0)
                                ? t.trackPosition()
                                : contador.getAndIncrement();
                        return new DeezerFaixaDTO(
                                t.id(),
                                pos,
                                t.title(),
                                t.duration() != null ? t.duration() : 0,
                                t.preview() == null ? "" : t.preview()
                        );
                    })
                    .toList();
        } catch (Exception ex) {
            log.warn("Não foi possível carregar faixas do álbum {} no Deezer: {}", deezerAlbumId, ex.getMessage());
            return List.of();
        }
    }

    private void atualizarFotoArtista(Artista artista, Long deezerArtistaId, String fotoUrl) {
        boolean mudou = false;
        if (deezerArtistaId != null && artista.getDeezerId() == null) {
            artista.setDeezerId(deezerArtistaId);
            mudou = true;
        }
        if (!isBlank(fotoUrl) && (isBlank(artista.getFotoUrl()) || artista.getFotoUrl().contains("picsum.photos"))) {
            artista.setFotoUrl(fotoUrl);
            mudou = true;
        }
        if (mudou) {
            artistaRepository.save(artista);
        }
    }

    /**
     * Gênero que veio do Deezer, ou null. Versões antigas mandavam a palavra "Artista" no lugar
     * do gênero (o front pode reenviar um resultado de busca antigo), e isso não é gênero.
     */
    static String generoReal(String genero) {
        return genero == null || genero.isBlank() || "Artista".equalsIgnoreCase(genero.trim()) ? null : genero.trim();
    }

    private Artista obterOuCriarArtista(Long deezerArtistaId, String nome, String fotoUrl, String genero) {
        String nomeLimpo = firstNonBlank(nome, "Artista Desconhecido");

        if (deezerArtistaId != null) {
            Optional<Artista> porDeezerId = artistaRepository.findByDeezerId(deezerArtistaId);
            if (porDeezerId.isPresent()) {
                Artista existente = porDeezerId.get();
                if (!isBlank(fotoUrl) && (isBlank(existente.getFotoUrl()) || existente.getFotoUrl().contains("picsum.photos"))) {
                    existente.setFotoUrl(fotoUrl);
                    return artistaRepository.save(existente);
                }
                return existente;
            }
        }

        Optional<Artista> porNome = artistaRepository.findFirstByNomeIgnoreCase(nomeLimpo);
        if (porNome.isPresent()) {
            Artista existente = porNome.get();
            if (deezerArtistaId != null && existente.getDeezerId() == null) {
                existente.setDeezerId(deezerArtistaId);
            }
            if (!isBlank(fotoUrl) && (isBlank(existente.getFotoUrl()) || existente.getFotoUrl().contains("picsum.photos"))) {
                existente.setFotoUrl(fotoUrl);
            }
            return artistaRepository.save(existente);
        }

        Artista novo = new Artista();
        novo.setDeezerId(deezerArtistaId);
        novo.setNome(nomeLimpo);
        novo.setGenero(firstNonBlank(genero, "Música"));
        novo.setBiografia("Artista importado do catálogo Deezer.");
        novo.setFotoUrl(firstNonBlank(fotoUrl, "https://picsum.photos/seed/artist-deezer/400/400"));
        return artistaRepository.save(novo);
    }

    private void preencherDetalhesDeezer(Obra obra) {
        if (obra.getDeezerId() == null) {
            return;
        }
        try {
            if (obra.getTipo() == TipoObra.ALBUM) {
                DzAlbumDetalhe detalhe = restClient.get()
                        .uri("/album/{id}", obra.getDeezerId())
                        .retrieve()
                        .body(DzAlbumDetalhe.class);

                if (detalhe != null) {
                    if (obra.getAnoLancamento() == null && !isBlank(detalhe.releaseDate()) && detalhe.releaseDate().length() >= 4) {
                        obra.setAnoLancamento(Integer.parseInt(detalhe.releaseDate().substring(0, 4)));
                    }
                    if (detalhe.genres() != null && detalhe.genres().data() != null && !detalhe.genres().data().isEmpty()) {
                        String generoDeezer = detalhe.genres().data().getFirst().name();
                        if (!isBlank(generoDeezer)) {
                            obra.setGenero(generoDeezer);
                        }
                    }
                    if (isBlank(obra.getTrechoAudioUrl()) && detalhe.tracks() != null && detalhe.tracks().data() != null) {
                        detalhe.tracks().data().stream()
                                .map(DzTrackResumo::preview)
                                .filter(p -> !isBlank(p))
                                .findFirst()
                                .ifPresent(obra::setTrechoAudioUrl);
                    }
                }
            } else if (obra.getTipo() == TipoObra.MUSICA) {
                DzTrackDetalhe detalhe = restClient.get()
                        .uri("/track/{id}", obra.getDeezerId())
                        .retrieve()
                        .body(DzTrackDetalhe.class);

                if (detalhe != null) {
                    if (isBlank(obra.getTrechoAudioUrl()) && !isBlank(detalhe.preview())) {
                        obra.setTrechoAudioUrl(detalhe.preview());
                    }
                    if (obra.getAnoLancamento() == null && !isBlank(detalhe.releaseDate()) && detalhe.releaseDate().length() >= 4) {
                        obra.setAnoLancamento(Integer.parseInt(detalhe.releaseDate().substring(0, 4)));
                    }
                }
            } else if (obra.getTipo() == TipoObra.ARTISTA) {
                DzTrackSearchResponse topTracks = restClient.get()
                        .uri("/artist/{id}/top?limit=3", obra.getDeezerId())
                        .retrieve()
                        .body(DzTrackSearchResponse.class);

                if (topTracks != null && topTracks.data() != null) {
                    topTracks.data().stream()
                            .map(DzTrackItem::preview)
                            .filter(p -> !isBlank(p))
                            .findFirst()
                            .ifPresent(obra::setTrechoAudioUrl);
                }
            }
        } catch (Exception ex) {
            log.warn("Falha ao buscar detalhes extras no Deezer para obra {}: {}", obra.getDeezerId(), ex.getMessage());
        }
    }

    private List<DeezerItemDTO> buscarMusicas(String q, int limit) {
        try {
            DzTrackSearchResponse resp = restClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .path("/search/track")
                            .queryParam("q", q)
                            .queryParam("limit", limit)
                            .build())
                    .retrieve()
                    .body(DzTrackSearchResponse.class);

            if (resp == null || resp.data() == null) {
                return List.of();
            }

            return resp.data().stream()
                    .map(t -> new DeezerItemDTO(
                            t.id(),
                            t.title(),
                            TipoObra.MUSICA,
                            "Música",
                            null,
                            t.album() != null ? firstNonBlank(t.album().coverBig(), t.album().coverMedium(), t.album().cover()) : null,
                            t.preview(),
                            t.artist() != null ? t.artist().id() : null,
                            t.artist() != null ? t.artist().name() : "Artista",
                            t.artist() != null ? firstNonBlank(t.artist().pictureBig(), t.artist().pictureMedium(), t.artist().picture()) : null
                    ))
                    .toList();
        } catch (Exception ex) {
            log.warn("Erro ao buscar músicas no Deezer: {}", ex.getMessage());
            return List.of();
        }
    }

    private List<DeezerItemDTO> buscarAlbuns(String q, int limit) {
        try {
            DzAlbumSearchResponse resp = restClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .path("/search/album")
                            .queryParam("q", q)
                            .queryParam("limit", limit)
                            .build())
                    .retrieve()
                    .body(DzAlbumSearchResponse.class);

            if (resp == null || resp.data() == null) {
                return List.of();
            }

            return resp.data().stream()
                    .map(a -> new DeezerItemDTO(
                            a.id(),
                            a.title(),
                            TipoObra.ALBUM,
                            "Álbum",
                            null,
                            firstNonBlank(a.coverBig(), a.coverMedium(), a.cover()),
                            "",
                            a.artist() != null ? a.artist().id() : null,
                            a.artist() != null ? a.artist().name() : "Artista",
                            a.artist() != null ? firstNonBlank(a.artist().pictureBig(), a.artist().pictureMedium(), a.artist().picture()) : null
                    ))
                    .toList();
        } catch (Exception ex) {
            log.warn("Erro ao buscar álbuns no Deezer: {}", ex.getMessage());
            return List.of();
        }
    }

    private List<DeezerItemDTO> buscarArtistas(String q, int limit) {
        try {
            DzArtistSearchResponse resp = restClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .path("/search/artist")
                            .queryParam("q", q)
                            .queryParam("limit", limit)
                            .build())
                    .retrieve()
                    .body(DzArtistSearchResponse.class);

            if (resp == null || resp.data() == null) {
                return List.of();
            }

            return resp.data().stream()
                    .map(art -> {
                        String foto = firstNonBlank(art.pictureBig(), art.pictureMedium(), art.picture());
                        return new DeezerItemDTO(
                                art.id(),
                                art.name(),
                                TipoObra.ARTISTA,
                                // A busca de artistas do Deezer não informa gênero: fica vazio (vira "Música" ao importar)
                                null,
                                null,
                                foto,
                                "",
                                art.id(),
                                art.name(),
                                foto
                        );
                    })
                    .toList();
        } catch (Exception ex) {
            log.warn("Erro ao buscar artistas no Deezer: {}", ex.getMessage());
            return List.of();
        }
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private String firstNonBlank(String... values) {
        for (String v : values) {
            if (!isBlank(v)) {
                return v;
            }
        }
        return "";
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record DzTrackSearchResponse(List<DzTrackItem> data) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record DzTrackItem(
            Long id,
            String title,
            String preview,
            DzArtistInfo artist,
            DzAlbumInfo album) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record DzTrackDetalhe(
            Long id,
            String title,
            String preview,
            @JsonProperty("release_date") String releaseDate) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record DzAlbumSearchResponse(List<DzAlbumInfo> data) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record DzAlbumInfo(
            Long id,
            String title,
            String cover,
            @JsonProperty("cover_medium") String coverMedium,
            @JsonProperty("cover_big") String coverBig,
            DzArtistInfo artist) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record DzAlbumDetalhe(
            Long id,
            String title,
            @JsonProperty("release_date") String releaseDate,
            DzGenreList genres,
            DzTrackList tracks) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record DzGenreList(List<DzGenre> data) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record DzGenre(Long id, String name) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record DzTrackList(List<DzTrackResumo> data) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record DzTrackResumo(
            Long id,
            String title,
            Integer duration,
            @JsonProperty("track_position") Integer trackPosition,
            String preview) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record DzArtistSearchResponse(List<DzArtistInfo> data) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record DzArtistInfo(
            Long id,
            String name,
            String picture,
            @JsonProperty("picture_medium") String pictureMedium,
            @JsonProperty("picture_big") String pictureBig) {}
}
