package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.ComentarioRequestDTO;
import br.edu.ifba.riffreview.dto.ComentarioResponseDTO;
import br.edu.ifba.riffreview.dto.CurtidaComentarioResponseDTO;

import java.util.List;

public interface ComentarioIService {

    List<ComentarioResponseDTO> listar(Long avaliacaoId, Long usuarioLogadoId);

    ComentarioResponseDTO comentar(Long avaliacaoId, ComentarioRequestDTO dto, Long usuarioLogadoId);

    ComentarioResponseDTO editar(Long comentarioId, String texto, Long usuarioLogadoId);

    void excluir(Long comentarioId, Long usuarioLogadoId);

    CurtidaComentarioResponseDTO curtir(Long comentarioId, boolean curtir, Long usuarioLogadoId);
}
