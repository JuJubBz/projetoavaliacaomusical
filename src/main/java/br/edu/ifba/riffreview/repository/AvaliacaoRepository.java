package br.edu.ifba.riffreview.repository;

import br.edu.ifba.riffreview.entity.Avaliacao;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface AvaliacaoRepository extends JpaRepository<Avaliacao, Long> {

    /** Likes menos dislikes de uma avaliação (votos "Útil" e "Não útil"). */
    String VOTOS_SALDO = """
            (SELECT COALESCE(SUM(CASE WHEN v.tipo = 'UTIL' THEN 1 WHEN v.tipo = 'NAO_UTIL' THEN -1 ELSE 0 END), 0)
               FROM votos_avaliacao v WHERE v.avaliacao_id = a.id)""";

    /** Só os likes, para desempatar. */
    String VOTOS_LIKES = """
            (SELECT COUNT(*) FROM votos_avaliacao v WHERE v.avaliacao_id = a.id AND v.tipo = 'UTIL')""";

    /** Filtros do Explorar e da busca. Todos os parâmetros vêm preenchidos (sem null) pelo AvaliacaoService. */
    String FILTROS = """
             WHERE (:tipo = '' OR o.tipo = :tipo)
               AND (:genero = '' OR LOWER(o.genero) = :genero OR LOWER(ar.genero) = :genero)
               AND a.nota >= :notaMin
               AND (:termo = '' OR LOWER(o.titulo) LIKE :termoLike ESCAPE '\\'
                    OR LOWER(ar.nome) LIKE :termoLike ESCAPE '\\'
                    OR LOWER(a.texto) LIKE :termoLike ESCAPE '\\')
            """;

    /**
     * Ids das avaliações filtradas, já na ordem certa:
     * 1. relevância para o termo buscado: título ou artista igual ao termo (3), começando com ele (2),
     *    contendo o termo (1) e, por último, avaliações que só citam o termo no texto (0);
     * 2. em "mais votadas", o saldo de likes menos dislikes (empate: mais likes primeiro);
     * 3. as mais recentes primeiro.
     * O gênero é escolhido numa lista (GET /api/obras/generos) e vale tanto o da obra quanto o do artista,
     * porque muitas obras do Deezer chegam sem gênero próprio.
     */
    @Query(value = """
            SELECT a.id FROM avaliacoes a
            JOIN obras o ON o.id = a.obra_id
            JOIN artistas ar ON ar.id = o.artista_id
            """ + FILTROS + """
            ORDER BY
              CASE WHEN :termo = '' THEN 0
                   WHEN LOWER(o.titulo) = :termo OR LOWER(ar.nome) = :termo THEN 3
                   WHEN LOWER(o.titulo) LIKE :termoInicio ESCAPE '\\' OR LOWER(ar.nome) LIKE :termoInicio ESCAPE '\\' THEN 2
                   WHEN LOWER(o.titulo) LIKE :termoLike ESCAPE '\\' OR LOWER(ar.nome) LIKE :termoLike ESCAPE '\\' THEN 1
                   ELSE 0 END DESC,
              CASE WHEN :maisVotadas = 1 THEN """ + VOTOS_SALDO + """
               ELSE 0 END DESC,
              CASE WHEN :maisVotadas = 1 THEN """ + VOTOS_LIKES + """
               ELSE 0 END DESC,
              a.criado_em DESC, a.id DESC
            """,
            countQuery = """
                    SELECT COUNT(*) FROM avaliacoes a
                    JOIN obras o ON o.id = a.obra_id
                    JOIN artistas ar ON ar.id = o.artista_id
                    """ + FILTROS,
            nativeQuery = true)
    Page<Long> buscarIdsFiltrados(
            @Param("tipo") String tipo,
            @Param("genero") String genero,
            @Param("notaMin") int notaMin,
            @Param("termo") String termo,
            @Param("termoLike") String termoLike,
            @Param("termoInicio") String termoInicio,
            @Param("maisVotadas") int maisVotadas,
            Pageable pageable);

    /** Avaliações de uma obra; "mais votadas" ordena por likes menos dislikes (a coluna curtidas não é mais usada). */
    @Query(value = """
            SELECT a.id FROM avaliacoes a
            WHERE a.obra_id = :obraId
            ORDER BY
              CASE WHEN :maisVotadas = 1 THEN """ + VOTOS_SALDO + """
               ELSE 0 END DESC,
              CASE WHEN :maisVotadas = 1 THEN """ + VOTOS_LIKES + """
               ELSE 0 END DESC,
              a.criado_em DESC, a.id DESC
            """,
            countQuery = "SELECT COUNT(*) FROM avaliacoes a WHERE a.obra_id = :obraId",
            nativeQuery = true)
    Page<Long> buscarIdsDaObra(@Param("obraId") Long obraId, @Param("maisVotadas") int maisVotadas, Pageable pageable);

    /** Carrega as avaliações dos ids com autor, obra e artista numa consulta só (a ordem é refeita no serviço). */
    @Query("""
            SELECT a FROM Avaliacao a
            JOIN FETCH a.autor
            JOIN FETCH a.obra o
            JOIN FETCH o.artista
            WHERE a.id IN :ids
            """)
    List<Avaliacao> carregarComDetalhes(@Param("ids") Collection<Long> ids);

    Page<Avaliacao> findByAutorId(Long autorId, Pageable pageable);

    /** Exclusão de conta. Votos e comentários nessas avaliações saem junto (ON DELETE CASCADE). */
    @Modifying
    @Query("DELETE FROM Avaliacao a WHERE a.autor.id = :autorId")
    int apagarDoAutor(@Param("autorId") Long autorId);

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
