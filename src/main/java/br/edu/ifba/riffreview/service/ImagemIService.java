package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.ImagemResponseDTO;
import br.edu.ifba.riffreview.entity.Imagem;
import org.springframework.web.multipart.MultipartFile;

public interface ImagemIService {

    ImagemResponseDTO salvar(MultipartFile arquivo, Long usuarioLogadoId);

    Imagem buscar(String id);

    /** Apaga a imagem antiga quando ela foi trocada, se for nossa e do mesmo dono. */
    void apagarSeForDoUsuario(String url, Long usuarioId);
}
