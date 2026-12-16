package br.edu.ifba.riffreview.controller;

import br.edu.ifba.riffreview.dto.ArtistaDetalheResponseDTO;
import br.edu.ifba.riffreview.dto.ArtistaResponseDTO;
import br.edu.ifba.riffreview.service.ArtistaIService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Endpoints REST de Artistas (listagem e Perfil do Artista).
 * Base: /api/artistas
 */
@RestController
@RequestMapping(path = "/api/artistas", produces = MediaType.APPLICATION_JSON_VALUE)
@RequiredArgsConstructor
public class ArtistaController {

    private final ArtistaIService artistaService;

    @GetMapping
    public ResponseEntity<List<ArtistaResponseDTO>> findAll() {
        return ResponseEntity.ok(artistaService.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ArtistaDetalheResponseDTO> findDetalheById(@PathVariable Long id,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(artistaService.findDetalheById(id, page, size));
    }
}
