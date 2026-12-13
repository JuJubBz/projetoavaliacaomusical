package br.edu.ifba.riffreview.repository;

import br.edu.ifba.riffreview.entity.GrupoVoto;
import br.edu.ifba.riffreview.entity.TipoVoto;
import br.edu.ifba.riffreview.entity.VotoAvaliacao;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

public interface VotoAvaliacaoRepository extends JpaRepository<VotoAvaliacao, Long> {

    Optional<VotoAvaliacao> findByUsuarioIdAndAvaliacaoIdAndGrupo(Long usuarioId, Long avaliacaoId, GrupoVoto grupo);

    List<VotoAvaliacao> findByUsuarioIdAndAvaliacaoId(Long usuarioId, Long avaliacaoId);

    @Modifying
    @Query("delete from VotoAvaliacao v where v.usuario.id = :usuarioId")
    int apagarDoUsuario(@Param("usuarioId") Long usuarioId);

    @Query("select v.avaliacao.id, v.tipo from VotoAvaliacao v where v.usuario.id = :usuarioId")
    List<Object[]> listarVotosDoUsuario(@Param("usuarioId") Long usuarioId);

    /** Linhas [avaliacaoId, tipo, quantidade] de várias avaliações em uma consulta só. */
    @Query("""
            select v.avaliacao.id, v.tipo, count(v) from VotoAvaliacao v
            where v.avaliacao.id in :ids
            group by v.avaliacao.id, v.tipo
            """)
    List<Object[]> contarAgrupado(@Param("ids") Collection<Long> ids);

    /** avaliacaoId → (tipo → quantidade). Avaliação sem votos não aparece no mapa. */
    default Map<Long, Map<TipoVoto, Long>> contarPorAvaliacao(Collection<Long> ids) {
        Map<Long, Map<TipoVoto, Long>> resultado = new HashMap<>();
        if (ids == null || ids.isEmpty()) return resultado;
        for (Object[] linha : contarAgrupado(ids)) {
            resultado.computeIfAbsent((Long) linha[0], k -> new EnumMap<>(TipoVoto.class))
                    .put((TipoVoto) linha[1], (Long) linha[2]);
        }
        return resultado;
    }
}
