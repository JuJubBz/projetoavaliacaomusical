package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.LoginRequestDTO;
import br.edu.ifba.riffreview.dto.UsuarioRequestDTO;
import br.edu.ifba.riffreview.dto.UsuarioResponseDTO;
import br.edu.ifba.riffreview.dto.UsuarioUpdateRequestDTO;

import java.util.List;

/** Contrato da camada de regras de negócio de Usuário / Perfil Pessoal. */
public interface UsuarioIService {

    List<UsuarioResponseDTO> findAll();

    UsuarioResponseDTO findById(Long id);

    UsuarioResponseDTO save(UsuarioRequestDTO dto);

    UsuarioResponseDTO update(UsuarioUpdateRequestDTO dto);

    void delete(Long id);

    UsuarioResponseDTO login(LoginRequestDTO dto);
}
