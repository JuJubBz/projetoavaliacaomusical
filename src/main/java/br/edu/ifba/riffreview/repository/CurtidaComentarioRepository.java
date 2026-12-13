package br.edu.ifba.riffreview.repository;

import br.edu.ifba.riffreview.entity.CurtidaComentario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

public interface CurtidaComentarioRepository extends JpaRepository<CurtidaComentario, Long> {

    boolean existsByUsuarioIdAndComentarioId(Long usuarioId, Long comentarioId);

    Optional<CurtidaComentario> findByUsuarioIdAndComentarioId(Long usuarioId, Long comentarioId);

    long countByComentarioId(Long comentarioId);

    @Modifying
    @Query("delete from CurtidaComentario c where c.usuario.id = :usuarioId")
    int apagarDoUsuario(@Param("usuarioId") Long usuarioId);

    @Query("select c.comentario.id, count(c) from CurtidaComentario c where c.comentario.id in :ids group by c.comentario.id")
    List<Object[]> contarAgrupado(@Param("ids") Collection<Long> ids);

    @Query("select c.comentario.id from CurtidaComentario c where c.usuario.id = :usuarioId and c.comentario.id in :ids")
    List<Long> listarCurtidosPeloUsuario(@Param("usuarioId") Long usuarioId, @Param("ids") Collection<Long> ids);

    default Map<Long, Long> contarPorComentario(Collection<Long> ids) {
        Map<Long, Long> resultado = new HashMap<>();
        if (ids == null || ids.isEmpty()) return resultado;
        for (Object[] linha : contarAgrupado(ids)) {
            resultado.put((Long) linha[0], (Long) linha[1]);
        }
        return resultado;
    }

    default Set<Long> curtidosPor(Long usuarioId, Collection<Long> ids) {
        if (usuarioId == null || ids == null || ids.isEmpty()) return Set.of();
        return new HashSet<>(listarCurtidosPeloUsuario(usuarioId, ids));
    }
}
