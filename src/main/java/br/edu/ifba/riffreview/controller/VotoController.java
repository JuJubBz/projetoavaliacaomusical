package br.edu.ifba.riffreview.controller;

import br.edu.ifba.riffreview.dto.MeuVotoDTO;
import br.edu.ifba.riffreview.dto.VotoRequestDTO;
import br.edu.ifba.riffreview.dto.VotosResponseDTO;
import br.edu.ifba.riffreview.entity.GrupoVoto;
import br.edu.ifba.riffreview.service.VotoIService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * RF19 e RF20 · Votos nas avaliações. Quem vota é sempre o usuário do token.
 * Para desfazer o voto de um grupo: DELETE /api/avaliacoes/{id}/voto/UTILIDADE (ou CONCORDANCIA).
 */
@RestController
@RequestMapping(path = "/api", produces = MediaType.APPLICATION_JSON_VALUE)
@RequiredArgsConstructor
public class VotoController {

    private final VotoIService votoService;

    @PutMapping(path = "/avaliacoes/{id}/voto", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<VotosResponseDTO> votar(@PathVariable Long id, @Valid @RequestBody VotoRequestDTO dto,
                                                  @AuthenticationPrincipal Long usuarioLogadoId) {
        return ResponseEntity.ok(votoService.votar(id, dto.tipo(), usuarioLogadoId));
    }

    @DeleteMapping("/avaliacoes/{id}/voto/{grupo}")
    public ResponseEntity<VotosResponseDTO> removerVoto(@PathVariable Long id, @PathVariable GrupoVoto grupo,
                                                        @AuthenticationPrincipal Long usuarioLogadoId) {
        return ResponseEntity.ok(votoService.removerVoto(id, grupo, usuarioLogadoId));
    }

    /** Público. Com token, também diz em que a pessoa votou. */
    @GetMapping("/avaliacoes/{id}/votos")
    public ResponseEntity<VotosResponseDTO> placar(@PathVariable Long id, @AuthenticationPrincipal Long usuarioLogadoId) {
        return ResponseEntity.ok(votoService.placar(id, usuarioLogadoId));
    }

    /** Todos os votos do usuário logado (exige token). */
    @GetMapping("/usuarios/me/votos")
    public ResponseEntity<List<MeuVotoDTO>> meusVotos(@AuthenticationPrincipal Long usuarioLogadoId) {
        return ResponseEntity.ok(votoService.meusVotos(usuarioLogadoId));
    }
}
