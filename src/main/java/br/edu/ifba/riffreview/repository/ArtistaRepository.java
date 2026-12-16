package br.edu.ifba.riffreview.repository;

import br.edu.ifba.riffreview.entity.Artista;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/** Repositório JPA para artistas. */
@Repository
public interface ArtistaRepository extends JpaRepository<Artista, Long> {

    List<Artista> findByNomeContainingIgnoreCaseOrGeneroContainingIgnoreCase(String nome, String genero);

    Optional<Artista> findByDeezerId(Long deezerId);

    Optional<Artista> findFirstByNomeIgnoreCase(String nome);

    @Query("SELECT DISTINCT a.genero FROM Artista a")
    List<String> listarGeneros();

    @Modifying
    @Query("UPDATE Artista a SET a.genero = :novo WHERE LOWER(a.genero) = LOWER(:antigo)")
    int trocarGenero(@Param("antigo") String antigo, @Param("novo") String novo);
}
