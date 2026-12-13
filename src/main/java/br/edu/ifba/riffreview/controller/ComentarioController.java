package br.edu.ifba.riffreview.controller;

import br.edu.ifba.riffreview.dto.ComentarioRequestDTO;
import br.edu.ifba.riffreview.dto.ComentarioResponseDTO;
import br.edu.ifba.riffreview.dto.ComentarioUpdateRequestDTO;
import br.edu.ifba.riffreview.dto.CurtidaComentarioResponseDTO;
import br.edu.ifba.riffreview.service.ComentarioIService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * RF21 a RF23 · Comentários, respostas e curtidas de comentário.
 * Listar é público; o resto exige token.
 */
@RestController
@RequestMapping(path = "/api", produces = MediaType.APPLICATION_JSON_VALUE)
@RequiredArgsConstructor
public class ComentarioController {

    private final ComentarioIService comentarioService;

    @GetMapping("/avaliacoes/{id}/comentarios")
    public ResponseEntity<List<ComentarioResponseDTO>> listar(@PathVariable Long id,
                                                              @AuthenticationPrincipal Long usuarioLogadoId) {
        return ResponseEntity.ok(comentarioService.listar(id, usuarioLogadoId));
    }

    @PostMapping(path = "/avaliacoes/{id}/comentarios", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ComentarioResponseDTO> comentar(@PathVariable Long id, @Valid @RequestBody ComentarioRequestDTO dto,
                                                          @AuthenticationPrincipal Long usuarioLogadoId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(comentarioService.comentar(id, dto, usuarioLogadoId));
    }

    @PutMapping(path = "/comentarios/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ComentarioResponseDTO> editar(@PathVariable Long id, @Valid @RequestBody ComentarioUpdateRequestDTO dto,
                                                        @AuthenticationPrincipal Long usuarioLogadoId) {
        return ResponseEntity.ok(comentarioService.editar(id, dto.texto(), usuarioLogadoId));
    }

    @DeleteMapping("/comentarios/{id}")
    public ResponseEntity<Void> excluir(@PathVariable Long id, @AuthenticationPrincipal Long usuarioLogadoId) {
        comentarioService.excluir(id, usuarioLogadoId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/comentarios/{id}/curtir")
    public ResponseEntity<CurtidaComentarioResponseDTO> curtir(@PathVariable Long id, @AuthenticationPrincipal Long usuarioLogadoId) {
        return ResponseEntity.ok(comentarioService.curtir(id, true, usuarioLogadoId));
    }

    @DeleteMapping("/comentarios/{id}/curtir")
    public ResponseEntity<CurtidaComentarioResponseDTO> descurtir(@PathVariable Long id, @AuthenticationPrincipal Long usuarioLogadoId) {
        return ResponseEntity.ok(comentarioService.curtir(id, false, usuarioLogadoId));
    }
}
