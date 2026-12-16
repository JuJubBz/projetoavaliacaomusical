package br.edu.ifba.riffreview.controller;

import br.edu.ifba.riffreview.dto.AvaliacaoRequestDTO;
import br.edu.ifba.riffreview.dto.AvaliacaoResponseDTO;
import br.edu.ifba.riffreview.dto.AvaliacaoUpdateRequestDTO;
import br.edu.ifba.riffreview.entity.TipoObra;
import br.edu.ifba.riffreview.service.AvaliacaoIService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Endpoints REST de Avaliações (Cards do Início, Explorar, Card Aberto e Criar Avaliação).
 * Base: /api/avaliacoes
 */
@RestController
@RequestMapping(path = "/api/avaliacoes", produces = MediaType.APPLICATION_JSON_VALUE)
@RequiredArgsConstructor
public class AvaliacaoController {

    private final AvaliacaoIService avaliacaoService;

    @GetMapping
    public ResponseEntity<List<AvaliacaoResponseDTO>> listar(
            @RequestParam(required = false) TipoObra tipo,
            @RequestParam(required = false) String genero,
            @RequestParam(required = false) Integer notaMin,
            @RequestParam(defaultValue = "recentes") String ordem,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return paginada(avaliacaoService.listar(tipo, genero, notaMin, ordem, q, page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<AvaliacaoResponseDTO> findById(@PathVariable Long id) {
        return ResponseEntity.ok(avaliacaoService.findById(id));
    }

    @GetMapping("/autor/{autorId}")
    public ResponseEntity<List<AvaliacaoResponseDTO>> findByAutor(@PathVariable Long autorId,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return paginada(avaliacaoService.findByAutorId(autorId, page, size));
    }

    @GetMapping("/obra/{obraId}")
    public ResponseEntity<List<AvaliacaoResponseDTO>> findByObra(@PathVariable Long obraId,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "recentes") String ordem) {
        return paginada(avaliacaoService.findByObraId(obraId, page, size, ordem));
    }

    @GetMapping("/artista/{artistaId}")
    public ResponseEntity<List<AvaliacaoResponseDTO>> findByArtista(@PathVariable Long artistaId,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return paginada(avaliacaoService.findByArtistaId(artistaId, page, size));
    }

    /** Mantém o corpo como array e publica metadados para clientes paginarem sem quebrar a API existente. */
    private static ResponseEntity<List<AvaliacaoResponseDTO>> paginada(Page<AvaliacaoResponseDTO> pagina) {
        return ResponseEntity.ok()
                .header("X-Has-Next", Boolean.toString(pagina.hasNext()))
                .header("X-Total-Elements", Long.toString(pagina.getTotalElements()))
                .header("X-Total-Pages", Integer.toString(pagina.getTotalPages()))
                .header("X-Page", Integer.toString(pagina.getNumber()))
                .header("X-Size", Integer.toString(pagina.getSize()))
                .body(pagina.getContent());
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<AvaliacaoResponseDTO> save(
            @Valid @RequestBody AvaliacaoRequestDTO dto,
            @AuthenticationPrincipal Long usuarioLogadoId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(avaliacaoService.save(dto, usuarioLogadoId));
    }

    @PutMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<AvaliacaoResponseDTO> update(
            @Valid @RequestBody AvaliacaoUpdateRequestDTO dto,
            @AuthenticationPrincipal Long usuarioLogadoId) {
        return ResponseEntity.ok(avaliacaoService.update(dto, usuarioLogadoId));
    }

    /** Incrementa o voto/curtida de um card. */
    @PostMapping("/{id}/curtir")
    public ResponseEntity<AvaliacaoResponseDTO> curtir(@PathVariable Long id) {
        return ResponseEntity.ok(avaliacaoService.curtir(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @PathVariable Long id,
            @AuthenticationPrincipal Long usuarioLogadoId) {
        avaliacaoService.delete(id, usuarioLogadoId);
        return ResponseEntity.noContent().build();
    }
}
