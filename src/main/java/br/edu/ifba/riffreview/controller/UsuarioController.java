package br.edu.ifba.riffreview.controller;

import br.edu.ifba.riffreview.dto.LoginResponseDTO;
import br.edu.ifba.riffreview.dto.UsuarioLoginRequestDTO;
import br.edu.ifba.riffreview.dto.UsuarioRequestDTO;
import br.edu.ifba.riffreview.dto.UsuarioResponseDTO;
import br.edu.ifba.riffreview.dto.UsuarioUpdateRequestDTO;
import br.edu.ifba.riffreview.security.JwtService;
import br.edu.ifba.riffreview.service.UsuarioIService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Endpoints REST de Usuarios e Autenticacao.
 * Base: /api/usuarios
 */
@RestController
@RequestMapping(path = "/api/usuarios", produces = MediaType.APPLICATION_JSON_VALUE)
@RequiredArgsConstructor
public class UsuarioController {

    private final UsuarioIService usuarioService;
    private final JwtService jwtService;

    @GetMapping
    public ResponseEntity<List<UsuarioResponseDTO>> findAll() {
        return ResponseEntity.ok(usuarioService.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<UsuarioResponseDTO> findById(@PathVariable Long id) {
        return ResponseEntity.ok(usuarioService.findById(id));
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<UsuarioResponseDTO> cadastrar(@Valid @RequestBody UsuarioRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(usuarioService.cadastrar(dto));
    }

    @PostMapping(path = "/login", consumes = MediaType.APPLICATION_JSON_VALUE)
    /** Confere e-mail e senha e devolve o token JWT junto com os dados do usuário. */
    public ResponseEntity<LoginResponseDTO> login(@Valid @RequestBody UsuarioLoginRequestDTO dto) {
        UsuarioResponseDTO usuario = usuarioService.login(dto);
        String token = jwtService.gerarToken(usuario.id());
        return ResponseEntity.ok(new LoginResponseDTO(token, "Bearer", jwtService.getValidadeEmSegundos(), usuario));
    }

    @PutMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<UsuarioResponseDTO> update(
            @Valid @RequestBody UsuarioUpdateRequestDTO dto,
            @AuthenticationPrincipal Long usuarioLogadoId) {
        return ResponseEntity.ok(usuarioService.update(dto, usuarioLogadoId));
    }
}
