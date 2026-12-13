package br.edu.ifba.riffreview.dto;

import java.util.List;

/**
 * Rede de um usuário: quem ele segue, quem o segue e os artistas que segue.
 * Amigos são as pessoas que aparecem nas duas primeiras listas.
 */
public record RedeResponseDTO(
        List<UsuarioPublicoDTO> seguindo,
        List<UsuarioPublicoDTO> seguidores,
        List<ArtistaResponseDTO> artistas) {
}
