package br.edu.ifba.riffreview.controller;

import br.edu.ifba.riffreview.dto.CodigoEnviadoResponseDTO;
import br.edu.ifba.riffreview.dto.RedefinirSenhaRequestDTO;
import br.edu.ifba.riffreview.dto.SolicitarCodigoRequestDTO;
import br.edu.ifba.riffreview.dto.TokenRedefinicaoResponseDTO;
import br.edu.ifba.riffreview.dto.VerificarCodigoRequestDTO;
import br.edu.ifba.riffreview.service.AutenticacaoEmailIService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Códigos por e-mail. Todas as rotas são públicas (quem usa ainda não tem login).
 * Base: /api/auth
 *
 * POST /cadastro/codigo  -> envia o código de confirmação do cadastro
 * POST /senha/codigo     -> envia o código de recuperação (resposta igual, tenha ou não conta)
 * POST /senha/verificar  -> troca o código certo por um token de uso único
 * POST /senha/redefinir  -> grava a nova senha com o token
 */
@RestController
@RequestMapping(path = "/api/auth", produces = MediaType.APPLICATION_JSON_VALUE)
@RequiredArgsConstructor
public class AutenticacaoController {

    private final AutenticacaoEmailIService autenticacaoEmailService;

    @PostMapping(path = "/cadastro/codigo", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<CodigoEnviadoResponseDTO> enviarCodigoCadastro(@Valid @RequestBody SolicitarCodigoRequestDTO dto) {
        return ResponseEntity.ok(autenticacaoEmailService.enviarCodigoCadastro(dto.email()));
    }

    @PostMapping(path = "/senha/codigo", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<CodigoEnviadoResponseDTO> solicitarRecuperacao(@Valid @RequestBody SolicitarCodigoRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.ACCEPTED).body(autenticacaoEmailService.solicitarRecuperacaoSenha(dto.email()));
    }

    @PostMapping(path = "/senha/verificar", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<TokenRedefinicaoResponseDTO> verificarCodigo(@Valid @RequestBody VerificarCodigoRequestDTO dto) {
        return ResponseEntity.ok(autenticacaoEmailService.verificarCodigoRecuperacao(dto.email(), dto.codigo()));
    }

    @PostMapping(path = "/senha/redefinir", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Void> redefinirSenha(@Valid @RequestBody RedefinirSenhaRequestDTO dto) {
        autenticacaoEmailService.redefinirSenha(dto.email(), dto.tokenRedefinicao(), dto.novaSenha());
        return ResponseEntity.noContent().build();
    }
}
