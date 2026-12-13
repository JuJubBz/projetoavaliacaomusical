package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.MeuVotoDTO;
import br.edu.ifba.riffreview.dto.VotosResponseDTO;
import br.edu.ifba.riffreview.entity.GrupoVoto;
import br.edu.ifba.riffreview.entity.TipoVoto;

import java.util.List;

public interface VotoIService {

    VotosResponseDTO votar(Long avaliacaoId, TipoVoto tipo, Long usuarioLogadoId);

    VotosResponseDTO removerVoto(Long avaliacaoId, GrupoVoto grupo, Long usuarioLogadoId);

    VotosResponseDTO placar(Long avaliacaoId, Long usuarioLogadoId);

    List<MeuVotoDTO> meusVotos(Long usuarioLogadoId);
}
