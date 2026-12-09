package br.edu.ifba.riffreview.mapper;

import br.edu.ifba.riffreview.dto.UsuarioRequestDTO;
import br.edu.ifba.riffreview.dto.UsuarioResponseDTO;
import br.edu.ifba.riffreview.dto.UsuarioUpdateRequestDTO;
import br.edu.ifba.riffreview.entity.Usuario;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Conversão centralizada entre Entity Usuario e seus DTOs.
 */
@Component
public class UsuarioMapper {

    public Usuario toEntity(UsuarioRequestDTO dto) {
        Usuario usuario = new Usuario();
        usuario.setNome(dto.nome().trim());
        usuario.setEmail(dto.email().trim().toLowerCase());
        usuario.setBio(trimOrNull(dto.bio()));
        usuario.setArtistasFavoritos(trimOrNull(dto.artistasFavoritos()));
        usuario.setAlbunsFavoritos(trimOrNull(dto.albunsFavoritos()));
        usuario.setMusicasFavoritas(trimOrNull(dto.musicasFavoritas()));
        return usuario;
    }

    public void updateEntity(Usuario usuario, UsuarioUpdateRequestDTO dto) {
        usuario.setNome(dto.nome().trim());
        usuario.setEmail(dto.email().trim().toLowerCase());
        usuario.setBio(trimOrNull(dto.bio()));
        usuario.setArtistasFavoritos(trimOrNull(dto.artistasFavoritos()));
        usuario.setAlbunsFavoritos(trimOrNull(dto.albunsFavoritos()));
        usuario.setMusicasFavoritas(trimOrNull(dto.musicasFavoritas()));
    }

    public UsuarioResponseDTO toResponse(Usuario usuario) {
        return new UsuarioResponseDTO(
                usuario.getId(),
                usuario.getNome(),
                usuario.getEmail(),
                usuario.getBio(),
                usuario.getArtistasFavoritos(),
                usuario.getAlbunsFavoritos(),
                usuario.getMusicasFavoritas());
    }

    public List<UsuarioResponseDTO> toResponseList(List<Usuario> usuarios) {
        return usuarios.stream().map(this::toResponse).toList();
    }

    private String trimOrNull(String value) {
        return value == null ? null : value.trim();
    }
}
