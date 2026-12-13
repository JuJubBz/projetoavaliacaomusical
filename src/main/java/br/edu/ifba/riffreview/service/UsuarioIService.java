package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.UsuarioLoginRequestDTO;
import br.edu.ifba.riffreview.dto.UsuarioRequestDTO;
import br.edu.ifba.riffreview.dto.UsuarioResponseDTO;
import br.edu.ifba.riffreview.dto.UsuarioUpdateRequestDTO;

import java.util.List;

public interface UsuarioIService {

    List<UsuarioResponseDTO> findAll();

    UsuarioResponseDTO findById(Long id);

    UsuarioResponseDTO cadastrar(UsuarioRequestDTO dto);

    UsuarioResponseDTO login(UsuarioLoginRequestDTO dto);

    UsuarioResponseDTO update(UsuarioUpdateRequestDTO dto, Long usuarioLogadoId);
}
