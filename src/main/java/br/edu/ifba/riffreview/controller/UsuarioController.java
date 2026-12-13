package br.edu.ifba.riffreview.controller;

import br.edu.ifba.riffreview.dto.LoginResponseDTO;
import br.edu.ifba.riffreview.dto.NomeUsuarioDisponivelDTO;
import br.edu.ifba.riffreview.dto.UsuarioLoginRequestDTO;
import br.edu.ifba.riffreview.dto.UsuarioPublicoDTO;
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
    /** Lista pública: só id, nome público, bio e favoritos (sem e-mail). */
    public ResponseEntity<List<UsuarioPublicoDTO>> findAll() {
        return ResponseEntity.ok(usuarioService.findAll());
    }

    /** Dados completos do usuário logado, para a tela de Configurações. Exige token. */
    @GetMapping("/me")
    public ResponseEntity<UsuarioResponseDTO> findMe(@AuthenticationPrincipal Long usuarioLogadoId) {
        return ResponseEntity.ok(usuarioService.findMe(usuarioLogadoId));
    }

    /** Perfil público de qualquer usuário. */
    /**
     * O @ está livre? Usado pelo onboarding e pelas Configurações enquanto a pessoa digita.
     * Público; com token, o @ que já é da pessoa aparece como disponível.
     */
    @GetMapping("/nome-usuario/disponivel")
    public ResponseEntity<NomeUsuarioDisponivelDTO> nomeUsuarioDisponivel(@RequestParam String valor,
                                                                           @AuthenticationPrincipal Long usuarioLogadoId) {
        String normalizado = valor.trim().toLowerCase();
        return ResponseEntity.ok(new NomeUsuarioDisponivelDTO(normalizado,
                usuarioService.nomeUsuarioDisponivel(normalizado, usuarioLogadoId)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<UsuarioPublicoDTO> findById(@PathVariable Long id) {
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
