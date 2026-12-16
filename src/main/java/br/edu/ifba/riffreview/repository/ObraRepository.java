package br.edu.ifba.riffreview.repository;

import br.edu.ifba.riffreview.entity.Obra;
import br.edu.ifba.riffreview.entity.TipoObra;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/** Repositório JPA para obras musicais (músicas, álbuns e artistas avaliáveis). */
@Repository
public interface ObraRepository extends JpaRepository<Obra, Long> {

    List<Obra> findByArtistaId(Long artistaId);

    List<Obra> findByArtistaIdAndTipo(Long artistaId, TipoObra tipo);

    List<Obra> findByTituloContainingIgnoreCaseOrGeneroContainingIgnoreCase(String titulo, String genero);

    Optional<Obra> findByDeezerIdAndTipo(Long deezerId, TipoObra tipo);

    Optional<Obra> findFirstByTituloIgnoreCaseAndTipo(String titulo, TipoObra tipo);

    @Query("SELECT DISTINCT o.genero FROM Obra o")
    List<String> listarGeneros();

    @Modifying
    @Query("UPDATE Obra o SET o.genero = :novo WHERE LOWER(o.genero) = LOWER(:antigo)")
    int trocarGenero(@Param("antigo") String antigo, @Param("novo") String novo);
}
