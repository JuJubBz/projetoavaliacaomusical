package br.edu.ifba.riffreview.controller;

import br.edu.ifba.riffreview.dto.AlterarEmailRequestDTO;
import br.edu.ifba.riffreview.dto.AlterarNomeRequestDTO;
import br.edu.ifba.riffreview.dto.AlterarSenhaRequestDTO;
import br.edu.ifba.riffreview.dto.CodigoEnviadoResponseDTO;
import br.edu.ifba.riffreview.dto.ConfirmarTrocaEmailRequestDTO;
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
 *
 * PUT    /nome             -> troca o nome do cadastro (senha)
 * POST   /email/codigo     -> manda código para o novo e-mail (senha); o e-mail ainda não muda
 * POST   /email/confirmar  -> com o código certo, troca o e-mail
 * PUT    /senha            -> troca a senha (senha atual)
 * DELETE                   -> exclui a conta (senha)
 */
@RestController
@RequestMapping(path = "/api/usuarios/me", produces = MediaType.APPLICATION_JSON_VALUE)
@RequiredArgsConstructor
public class ContaController {

    private final ContaIService contaService;

    @PutMapping(path = "/nome", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<UsuarioResponseDTO> alterarNome(@Valid @RequestBody AlterarNomeRequestDTO dto,
                                                          @AuthenticationPrincipal Long usuarioLogadoId) {
        return ResponseEntity.ok(contaService.alterarNome(usuarioLogadoId, dto.novoNome(), dto.senhaAtual()));
    }

    @PostMapping(path = "/email/codigo", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<CodigoEnviadoResponseDTO> solicitarTrocaEmail(@Valid @RequestBody AlterarEmailRequestDTO dto,
                                                                         @AuthenticationPrincipal Long usuarioLogadoId) {
        return ResponseEntity.ok(contaService.solicitarTrocaEmail(usuarioLogadoId, dto.novoEmail(), dto.senhaAtual()));
    }

    @PostMapping(path = "/email/confirmar", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<UsuarioResponseDTO> confirmarTrocaEmail(@Valid @RequestBody ConfirmarTrocaEmailRequestDTO dto,
                                                                  @AuthenticationPrincipal Long usuarioLogadoId) {
        return ResponseEntity.ok(contaService.confirmarTrocaEmail(usuarioLogadoId, dto.novoEmail(), dto.codigo()));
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
