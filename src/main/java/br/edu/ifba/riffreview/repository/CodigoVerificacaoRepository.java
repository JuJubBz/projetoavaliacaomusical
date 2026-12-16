package br.edu.ifba.riffreview.repository;

import br.edu.ifba.riffreview.entity.CodigoVerificacao;
import br.edu.ifba.riffreview.entity.FinalidadeCodigo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Optional;

public interface CodigoVerificacaoRepository extends JpaRepository<CodigoVerificacao, Long> {

    /** O código mais recente do e-mail para aquela finalidade (é o único que pode valer). */
    Optional<CodigoVerificacao> findFirstByEmailAndFinalidadeOrderByCriadoEmDesc(String email, FinalidadeCodigo finalidade);

    /** Quantos códigos o e-mail pediu desde um momento (limite por hora). */
    long countByEmailAndFinalidadeAndCriadoEmAfter(String email, FinalidadeCodigo finalidade, LocalDateTime desde);

    Optional<CodigoVerificacao> findByTokenHash(String tokenHash);

    /** Pediu um código novo: os anteriores daquele e-mail e finalidade deixam de valer. */
    @Modifying
    @Query("""
            update CodigoVerificacao c set c.invalidadoEm = :agora
            where c.email = :email and c.finalidade = :finalidade
              and c.usadoEm is null and c.invalidadoEm is null
            """)
    int invalidarAtivos(@Param("email") String email,
                        @Param("finalidade") FinalidadeCodigo finalidade,
                        @Param("agora") LocalDateTime agora);

    /** Limpeza: códigos com mais de um dia não servem nem para o limite por hora. */
    @Modifying
    @Query("delete from CodigoVerificacao c where c.criadoEm < :limite")
    int apagarCriadosAntesDe(@Param("limite") LocalDateTime limite);
}
