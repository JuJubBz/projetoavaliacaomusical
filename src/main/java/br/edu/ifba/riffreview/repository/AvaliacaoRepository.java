package br.edu.ifba.riffreview.repository;

import br.edu.ifba.riffreview.entity.Avaliacao;
import br.edu.ifba.riffreview.entity.TipoObra;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface AvaliacaoRepository extends JpaRepository<Avaliacao, Long> {

    @Query("""
            SELECT a FROM Avaliacao a
            JOIN FETCH a.autor
            JOIN FETCH a.obra o
            JOIN FETCH o.artista
            WHERE (:tipo IS NULL OR o.tipo = :tipo)
              AND (:genero = '' OR LOWER(o.genero) LIKE LOWER(CONCAT('%', :genero, '%')))
              AND (:notaMin IS NULL OR a.nota >= :notaMin)
            """)
    List<Avaliacao> filtrar(
            @Param("tipo") TipoObra tipo,
            @Param("genero") String genero,
            @Param("notaMin") Integer notaMin,
            Sort sort);

    List<Avaliacao> findByAutorIdOrderByCriadoEmDesc(Long autorId);

    /** Exclusão de conta. Votos e comentários nessas avaliações saem junto (ON DELETE CASCADE). */
    @Modifying
    @Query("DELETE FROM Avaliacao a WHERE a.autor.id = :autorId")
    int apagarDoAutor(@Param("autorId") Long autorId);

    List<Avaliacao> findByObraIdOrderByCriadoEmDesc(Long obraId);

    List<Avaliacao> findByObraArtistaIdOrderByCriadoEmDesc(Long artistaId);

    @Query("SELECT COALESCE(AVG(a.nota), 0) FROM Avaliacao a WHERE a.obra.id = :obraId")
    Double calcularMediaPorObra(@Param("obraId") Long obraId);

    long countByObraId(Long obraId);

    default long contarPorObra(Long obraId) {
        return countByObraId(obraId);
    }

    @Query("SELECT COALESCE(AVG(a.nota), 0) FROM Avaliacao a WHERE a.obra.artista.id = :artistaId")
    Double calcularMediaPorArtista(@Param("artistaId") Long artistaId);

    @Query("SELECT COUNT(a) FROM Avaliacao a WHERE a.obra.artista.id = :artistaId")
    long contarPorArtista(@Param("artistaId") Long artistaId);
}
