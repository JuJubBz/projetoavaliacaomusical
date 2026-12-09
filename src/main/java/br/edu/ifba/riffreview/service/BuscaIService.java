package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.BuscaResponseDTO;

/** Contrato da barra de Busca global (perfis pessoais, artistas, álbuns e músicas). */
public interface BuscaIService {

    BuscaResponseDTO buscar(String termo);
}
