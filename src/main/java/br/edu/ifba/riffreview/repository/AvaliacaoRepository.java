package br.edu.ifba.riffreview.repository;

import br.edu.ifba.riffreview.entity.Avaliacao;
import br.edu.ifba.riffreview.entity.TipoObra;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Repositório JPA para avaliações (cards do RiffReview).
 * Inclui consultas com filtros para a tela Explorar e médias para o Perfil do Artista.
 */
@Repository
public interface AvaliacaoRepository extends JpaRepository<Avaliacao, Long> {

    List<Avaliacao> findByAutorIdOrderByCriadoEmDesc(Long autorId);

    List<Avaliacao> findByObraIdOrderByCriadoEmDesc(Long obraId);

    List<Avaliacao> findByObraArtistaIdOrderByCriadoEmDesc(Long artistaId);

    @Query("""
            SELECT a FROM Avaliacao a
            JOIN FETCH a.autor
            JOIN FETCH a.obra o
            JOIN FETCH o.artista art
            WHERE (:tipo IS NULL OR o.tipo = :tipo)
              AND (:genero IS NULL OR LOWER(o.genero) LIKE LOWER(CONCAT('%', :genero, '%')))
              AND (:notaMin IS NULL OR a.nota >= :notaMin)
            """)
    List<Avaliacao> filtrar(
            @Param("tipo") TipoObra tipo,
            @Param("genero") String genero,
            @Param("notaMin") Integer notaMin,
            Sort sort);

    @Query("SELECT AVG(a.nota) FROM Avaliacao a WHERE a.obra.id = :obraId")
    Double calcularMediaPorObra(@Param("obraId") Long obraId);

    @Query("SELECT COUNT(a) FROM Avaliacao a WHERE a.obra.id = :obraId")
    Long contarPorObra(@Param("obraId") Long obraId);

    @Query("SELECT AVG(a.nota) FROM Avaliacao a WHERE a.obra.artista.id = :artistaId")
    Double calcularMediaPorArtista(@Param("artistaId") Long artistaId);

    @Query("SELECT COUNT(a) FROM Avaliacao a WHERE a.obra.artista.id = :artistaId")
    Long contarPorArtista(@Param("artistaId") Long artistaId);
}
