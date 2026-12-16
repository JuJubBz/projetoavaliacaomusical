package br.edu.ifba.riffreview.controller;

import br.edu.ifba.riffreview.dto.ObraDetalheResponseDTO;
import br.edu.ifba.riffreview.dto.ObraManualRequestDTO;
import br.edu.ifba.riffreview.dto.ObraResponseDTO;
import br.edu.ifba.riffreview.service.ObraIService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Endpoints REST de Obras musicais (músicas, álbuns e artistas avaliáveis).
 * Base: /api/obras
 */
@RestController
@RequestMapping(path = "/api/obras", produces = MediaType.APPLICATION_JSON_VALUE)
@RequiredArgsConstructor
public class ObraController {

    private final ObraIService obraService;

    @GetMapping
    public ResponseEntity<List<ObraResponseDTO>> findAll() {
        return ResponseEntity.ok(obraService.findAll());
    }

    /** Gêneros que existem nas obras e nos artistas cadastrados, para o filtro do Explorar. */
    @GetMapping("/generos")
    public ResponseEntity<List<String>> listarGeneros() {
        return ResponseEntity.ok(obraService.listarGeneros());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ObraResponseDTO> findById(@PathVariable Long id) {
        return ResponseEntity.ok(obraService.findById(id));
    }

    @GetMapping("/{id}/detalhe")
    public ResponseEntity<ObraDetalheResponseDTO> findDetalheById(
            @PathVariable Long id,
            @RequestParam(defaultValue = "recentes") String ordem,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(obraService.findDetalheById(id, ordem, page, size));
    }

    @PostMapping(path = "/manual", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ObraResponseDTO> cadastrarManual(@Valid @RequestBody ObraManualRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(obraService.cadastrarManual(dto));
    }
}
