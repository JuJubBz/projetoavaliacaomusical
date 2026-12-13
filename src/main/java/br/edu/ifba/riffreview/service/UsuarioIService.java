package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.UsuarioLoginRequestDTO;
import br.edu.ifba.riffreview.dto.UsuarioPublicoDTO;
import br.edu.ifba.riffreview.dto.UsuarioRequestDTO;
import br.edu.ifba.riffreview.dto.UsuarioResponseDTO;
import br.edu.ifba.riffreview.dto.UsuarioUpdateRequestDTO;

import java.util.List;

public interface UsuarioIService {

    List<UsuarioPublicoDTO> findAll();

    UsuarioPublicoDTO findById(Long id);

    /** Dados completos do próprio usuário (com e-mail e nome do cadastro). */
    UsuarioResponseDTO findMe(Long usuarioLogadoId);

    UsuarioResponseDTO cadastrar(UsuarioRequestDTO dto);

    UsuarioResponseDTO login(UsuarioLoginRequestDTO dto);

    UsuarioResponseDTO update(UsuarioUpdateRequestDTO dto, Long usuarioLogadoId);

    /** O @ pode ser usado por esta pessoa? (formato válido e ninguém mais com ele) */
    boolean nomeUsuarioDisponivel(String nomeUsuario, Long usuarioLogadoId);
}
