package br.edu.ifba.riffreview.controller;

import br.edu.ifba.riffreview.dto.ImagemResponseDTO;
import br.edu.ifba.riffreview.entity.Imagem;
import br.edu.ifba.riffreview.service.ImagemIService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.concurrent.TimeUnit;

/**
 * Upload e leitura de imagens (foto de perfil e imagem da avaliação).
 * POST exige token; GET é público para as imagens aparecerem no feed.
 */
@RestController
@RequestMapping("/api/imagens")
@RequiredArgsConstructor
public class ImagemController {

    private final ImagemIService imagemService;

    /** multipart/form-data com o campo "arquivo". */
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ImagemResponseDTO> enviar(@RequestParam("arquivo") MultipartFile arquivo,
                                                    @AuthenticationPrincipal Long usuarioLogadoId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(imagemService.salvar(arquivo, usuarioLogadoId));
    }

    /** A imagem nunca muda (trocar a foto gera outro id), então o navegador pode guardar por 1 ano. */
    @GetMapping("/{id}")
    public ResponseEntity<byte[]> ver(@PathVariable String id) {
        Imagem imagem = imagemService.buscar(id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(imagem.getTipoConteudo()))
                .cacheControl(CacheControl.maxAge(365, TimeUnit.DAYS).cachePublic().immutable())
                .body(imagem.getConteudo());
    }
}
