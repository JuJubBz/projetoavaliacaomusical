package br.edu.ifba.riffreview.controller;

import br.edu.ifba.riffreview.dto.BuscaResponseDTO;
import br.edu.ifba.riffreview.service.BuscaIService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * Endpoint da barra de Busca no topo do RiffReview.
 * Base: /api/busca?q=...
 */
@RestController
@RequestMapping(path = "/api/busca", produces = MediaType.APPLICATION_JSON_VALUE)
@RequiredArgsConstructor
public class BuscaController {

    private final BuscaIService buscaService;

    @GetMapping
    public ResponseEntity<BuscaResponseDTO> buscar(@RequestParam(name = "q", defaultValue = "") String termo) {
        return ResponseEntity.ok(buscaService.buscar(termo));
    }
}
