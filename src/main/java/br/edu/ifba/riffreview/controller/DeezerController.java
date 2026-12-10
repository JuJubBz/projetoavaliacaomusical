package br.edu.ifba.riffreview.controller;

import br.edu.ifba.riffreview.dto.ArtistaResponseDTO;
import br.edu.ifba.riffreview.dto.DeezerItemDTO;
import br.edu.ifba.riffreview.dto.ObraResponseDTO;
import br.edu.ifba.riffreview.entity.TipoObra;
import br.edu.ifba.riffreview.service.DeezerIService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Endpoints REST de integração com a API pública do Deezer.
 * Base: /api/deezer
 */
@RestController
@RequestMapping(path = "/api/deezer", produces = MediaType.APPLICATION_JSON_VALUE)
@RequiredArgsConstructor
public class DeezerController {

    private final DeezerIService deezerService;

    @GetMapping("/buscar")
    public ResponseEntity<List<DeezerItemDTO>> buscar(
            @RequestParam(name = "q", defaultValue = "") String termo,
            @RequestParam(required = false) TipoObra tipo) {
        return ResponseEntity.ok(deezerService.buscar(termo, tipo));
    }

    @PostMapping(path = "/importar", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ObraResponseDTO> importarObra(@RequestBody DeezerItemDTO item) {
        return ResponseEntity.ok(deezerService.importarObra(item));
    }

    @PostMapping(path = "/importar-artista", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ArtistaResponseDTO> importarArtista(@RequestBody DeezerItemDTO item) {
        return ResponseEntity.ok(deezerService.importarArtista(item));
    }
}
