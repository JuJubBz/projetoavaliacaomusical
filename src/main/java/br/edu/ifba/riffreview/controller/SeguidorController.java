package br.edu.ifba.riffreview.controller;

import br.edu.ifba.riffreview.dto.ArtistaResponseDTO;
import br.edu.ifba.riffreview.dto.RedeResponseDTO;
import br.edu.ifba.riffreview.dto.UsuarioPublicoDTO;
import br.edu.ifba.riffreview.service.SeguidorIService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * RF24 e RF25 · Seguir pessoas e artistas.
 * Os GET são públicos. POST e DELETE exigem token: quem segue é sempre o usuário do token.
 */
@RestController
@RequestMapping(path = "/api", produces = MediaType.APPLICATION_JSON_VALUE)
@RequiredArgsConstructor
public class SeguidorController {

    private final SeguidorIService seguidorService;

    /* ---------- pessoas ---------- */

    @PostMapping("/usuarios/{id}/seguir")
    public ResponseEntity<Void> seguirUsuario(@PathVariable Long id, @AuthenticationPrincipal Long usuarioLogadoId) {
        seguidorService.seguirUsuario(id, usuarioLogadoId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/usuarios/{id}/seguir")
    public ResponseEntity<Void> deixarDeSeguirUsuario(@PathVariable Long id, @AuthenticationPrincipal Long usuarioLogadoId) {
        seguidorService.deixarDeSeguirUsuario(id, usuarioLogadoId);
        return ResponseEntity.noContent().build();
    }

    /** RF27 · Remove alguém da própria lista de seguidores. */
    @DeleteMapping("/usuarios/me/seguidores/{seguidorId}")
    public ResponseEntity<Void> removerSeguidor(@PathVariable Long seguidorId, @AuthenticationPrincipal Long usuarioLogadoId) {
        seguidorService.removerSeguidor(seguidorId, usuarioLogadoId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/usuarios/{id}/seguindo")
    public ResponseEntity<List<UsuarioPublicoDTO>> listarSeguindo(@PathVariable Long id) {
        return ResponseEntity.ok(seguidorService.listarSeguindo(id));
    }

    @GetMapping("/usuarios/{id}/seguidores")
    public ResponseEntity<List<UsuarioPublicoDTO>> listarSeguidores(@PathVariable Long id) {
        return ResponseEntity.ok(seguidorService.listarSeguidores(id));
    }

    /** Tudo de uma vez (seguindo, seguidores e artistas), para o front montar o estado em uma chamada. */
    @GetMapping("/usuarios/{id}/rede")
    public ResponseEntity<RedeResponseDTO> buscarRede(@PathVariable Long id) {
        return ResponseEntity.ok(seguidorService.buscarRede(id));
    }

    /* ---------- artistas ---------- */

    @PostMapping("/artistas/{id}/seguir")
    public ResponseEntity<Void> seguirArtista(@PathVariable Long id, @AuthenticationPrincipal Long usuarioLogadoId) {
        seguidorService.seguirArtista(id, usuarioLogadoId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/artistas/{id}/seguir")
    public ResponseEntity<Void> deixarDeSeguirArtista(@PathVariable Long id, @AuthenticationPrincipal Long usuarioLogadoId) {
        seguidorService.deixarDeSeguirArtista(id, usuarioLogadoId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/usuarios/{id}/artistas-seguidos")
    public ResponseEntity<List<ArtistaResponseDTO>> listarArtistasSeguidos(@PathVariable Long id) {
        return ResponseEntity.ok(seguidorService.listarArtistasSeguidos(id));
    }
}
