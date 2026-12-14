package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.ArtistaResponseDTO;
import br.edu.ifba.riffreview.dto.RedeResponseDTO;
import br.edu.ifba.riffreview.dto.UsuarioPublicoDTO;

import java.util.List;

public interface SeguidorIService {

    void seguirUsuario(Long seguidoId, Long usuarioLogadoId);

    void deixarDeSeguirUsuario(Long seguidoId, Long usuarioLogadoId);

    /** RF27 · Remove um seguidor da lista do usuário autenticado. */
    void removerSeguidor(Long seguidorId, Long usuarioLogadoId);

    List<UsuarioPublicoDTO> listarSeguindo(Long usuarioId);

    List<UsuarioPublicoDTO> listarSeguidores(Long usuarioId);

    void seguirArtista(Long artistaId, Long usuarioLogadoId);

    void deixarDeSeguirArtista(Long artistaId, Long usuarioLogadoId);

    List<ArtistaResponseDTO> listarArtistasSeguidos(Long usuarioId);

    RedeResponseDTO buscarRede(Long usuarioId);
}
