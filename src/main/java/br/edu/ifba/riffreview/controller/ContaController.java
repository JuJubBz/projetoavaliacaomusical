package br.edu.ifba.riffreview.controller;

import br.edu.ifba.riffreview.dto.AlterarEmailRequestDTO;
import br.edu.ifba.riffreview.dto.AlterarSenhaRequestDTO;
import br.edu.ifba.riffreview.dto.ExcluirContaRequestDTO;
import br.edu.ifba.riffreview.dto.UsuarioResponseDTO;
import br.edu.ifba.riffreview.service.ContaIService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/**
 * RF07 · Gerenciar conta. Tudo exige token e a senha atual no corpo.
 * Base: /api/usuarios/me
 */
@RestController
@RequestMapping(path = "/api/usuarios/me", produces = MediaType.APPLICATION_JSON_VALUE)
@RequiredArgsConstructor
public class ContaController {

    private final ContaIService contaService;

    @PutMapping(path = "/email", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<UsuarioResponseDTO> alterarEmail(@Valid @RequestBody AlterarEmailRequestDTO dto,
                                                           @AuthenticationPrincipal Long usuarioLogadoId) {
        return ResponseEntity.ok(contaService.alterarEmail(usuarioLogadoId, dto.novoEmail(), dto.senhaAtual()));
    }

    @PutMapping(path = "/senha", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Void> alterarSenha(@Valid @RequestBody AlterarSenhaRequestDTO dto,
                                             @AuthenticationPrincipal Long usuarioLogadoId) {
        contaService.alterarSenha(usuarioLogadoId, dto.senhaAtual(), dto.novaSenha());
        return ResponseEntity.noContent().build();
    }

    /** DELETE com corpo ({ "senha": "..." }): a senha confirma a exclusão. */
    @DeleteMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Void> excluirConta(@Valid @RequestBody ExcluirContaRequestDTO dto,
                                             @AuthenticationPrincipal Long usuarioLogadoId) {
        contaService.excluirConta(usuarioLogadoId, dto.senha());
        return ResponseEntity.noContent().build();
    }
}
