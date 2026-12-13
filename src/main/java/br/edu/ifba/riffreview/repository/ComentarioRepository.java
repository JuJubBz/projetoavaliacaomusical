package br.edu.ifba.riffreview.repository;

import br.edu.ifba.riffreview.entity.Comentario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public interface ComentarioRepository extends JpaRepository<Comentario, Long> {

    /** Todos os comentários e respostas da avaliação, com o autor junto. */
    @Query("select c from Comentario c join fetch c.autor where c.avaliacao.id = :avaliacaoId order by c.criadoEm asc")
    List<Comentario> listarDaAvaliacao(@Param("avaliacaoId") Long avaliacaoId);

    /** Respostas de outras pessoas a esses comentários saem junto (ON DELETE CASCADE em pai_id). */
    @Modifying
    @Query("delete from Comentario c where c.autor.id = :autorId")
    int apagarDoAutor(@Param("autorId") Long autorId);

    @Query("""
            select c.avaliacao.id, count(c) from Comentario c
            where c.avaliacao.id in :ids
            group by c.avaliacao.id
            """)
    List<Object[]> contarAgrupado(@Param("ids") Collection<Long> ids);

    /** avaliacaoId → total de comentários (contando respostas). */
    default Map<Long, Long> contarPorAvaliacao(Collection<Long> ids) {
        Map<Long, Long> resultado = new HashMap<>();
        if (ids == null || ids.isEmpty()) return resultado;
        for (Object[] linha : contarAgrupado(ids)) {
            resultado.put((Long) linha[0], (Long) linha[1]);
        }
        return resultado;
    }
}
