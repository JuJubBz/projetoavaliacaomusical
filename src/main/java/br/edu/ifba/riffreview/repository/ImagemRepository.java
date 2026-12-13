package br.edu.ifba.riffreview.repository;

import br.edu.ifba.riffreview.entity.Imagem;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ImagemRepository extends JpaRepository<Imagem, String> {
}
