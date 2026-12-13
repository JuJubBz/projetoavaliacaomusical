package br.edu.ifba.riffreview.mapper;

import br.edu.ifba.riffreview.dto.UsuarioPublicoDTO;
import br.edu.ifba.riffreview.dto.UsuarioResponseDTO;
import br.edu.ifba.riffreview.entity.Usuario;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class UsuarioMapper {

    public UsuarioResponseDTO toResponse(Usuario u) {
        if (u == null) return null;
        return new UsuarioResponseDTO(
                u.getId(),
                u.getNome(),
                u.getEmail(),
                u.getBio(),
                u.getArtistasFavoritos(),
                u.getAlbunsFavoritos(),
                u.getMusicasFavoritas(),
                u.getTermosAceitosEm(),
                u.getVersaoTermosAceitos(),
                u.getNomeExibicao(),
                u.getNomeUsuario(),
                u.getFotoUrl(),
                u.getGeneros()
        );
    }

    public List<UsuarioResponseDTO> toResponseList(List<Usuario> usuarios) {
        return usuarios.stream().map(this::toResponse).toList();
    }

    /** Versão pública, sem e-mail e sem o nome do cadastro. */
    public UsuarioPublicoDTO toPublico(Usuario u) {
        if (u == null) return null;
        return new UsuarioPublicoDTO(
                u.getId(),
                u.getNomePublico(),
                u.getBio(),
                u.getArtistasFavoritos(),
                u.getAlbunsFavoritos(),
                u.getMusicasFavoritas(),
                u.getNomeUsuario(),
                u.getFotoUrl(),
                u.getGeneros()
        );
    }

    public List<UsuarioPublicoDTO> toPublicoList(List<Usuario> usuarios) {
        return usuarios.stream().map(this::toPublico).toList();
    }
}
