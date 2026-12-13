package br.edu.ifba.riffreview.dto;

/**
 * Resposta do upload. "url" é o caminho a guardar em fotoUrl ou imagemUrl
 * (ex.: /api/imagens/3f2a...); o front completa com o endereço da API.
 */
public record ImagemResponseDTO(String id, String url, String tipoConteudo, long tamanho) {
}
