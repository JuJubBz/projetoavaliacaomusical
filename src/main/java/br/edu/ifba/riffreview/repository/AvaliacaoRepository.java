package br.edu.ifba.riffreview.repository;

import br.edu.ifba.riffreview.entity.Avaliacao;
import br.edu.ifba.riffreview.entity.TipoObra;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface AvaliacaoRepository extends JpaRepository<Avaliacao, Long> {

    @Query(value = """
            SELECT a FROM Avaliacao a
            JOIN FETCH a.autor
            JOIN FETCH a.obra o
            JOIN FETCH o.artista
            WHERE (:tipo IS NULL OR o.tipo = :tipo)
              AND (:genero = '' OR LOWER(o.genero) LIKE LOWER(CONCAT('%', :genero, '%')))
              AND (:notaMin IS NULL OR a.nota >= :notaMin)
            """,
            countQuery = """
                    SELECT COUNT(a) FROM Avaliacao a
                    JOIN a.obra o
                    WHERE (:tipo IS NULL OR o.tipo = :tipo)
                      AND (:genero = '' OR LOWER(o.genero) LIKE LOWER(CONCAT('%', :genero, '%')))
                      AND (:notaMin IS NULL OR a.nota >= :notaMin)
                    """)
    Page<Avaliacao> filtrar(
            @Param("tipo") TipoObra tipo,
            @Param("genero") String genero,
            @Param("notaMin") Integer notaMin,
            Pageable pageable);

    Page<Avaliacao> findByAutorId(Long autorId, Pageable pageable);

    /** Exclusão de conta. Votos e comentários nessas avaliações saem junto (ON DELETE CASCADE). */
    @Modifying
    @Query("DELETE FROM Avaliacao a WHERE a.autor.id = :autorId")
    int apagarDoAutor(@Param("autorId") Long autorId);

    Page<Avaliacao> findByObraId(Long obraId, Pageable pageable);

    Page<Avaliacao> findByObraArtistaId(Long artistaId, Pageable pageable);

    @Query("SELECT a.nota, COUNT(a) FROM Avaliacao a WHERE a.obra.id = :obraId GROUP BY a.nota")
    List<Object[]> contarPorNotaDaObra(@Param("obraId") Long obraId);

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
