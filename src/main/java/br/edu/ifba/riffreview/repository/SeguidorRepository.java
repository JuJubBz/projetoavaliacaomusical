package br.edu.ifba.riffreview.repository;

import br.edu.ifba.riffreview.entity.Seguidor;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface SeguidorRepository extends JpaRepository<Seguidor, Long> {

    boolean existsBySeguidorIdAndSeguidoId(Long seguidorId, Long seguidoId);

    Optional<Seguidor> findBySeguidorIdAndSeguidoId(Long seguidorId, Long seguidoId);

    /** Exclusão de conta: quem a pessoa segue e quem segue ela. */
    @Modifying
    @Query("delete from Seguidor s where s.seguidor.id = :usuarioId or s.seguido.id = :usuarioId")
    int apagarDoUsuario(@Param("usuarioId") Long usuarioId);

    /** Quem o usuário segue (traz a pessoa junto para não fazer uma consulta por linha). */
    @Query("select s from Seguidor s join fetch s.seguido where s.seguidor.id = :usuarioId order by s.criadoEm desc")
    List<Seguidor> listarSeguindo(@Param("usuarioId") Long usuarioId);

    /** Quem segue o usuário. */
    @Query("select s from Seguidor s join fetch s.seguidor where s.seguido.id = :usuarioId order by s.criadoEm desc")
    List<Seguidor> listarSeguidores(@Param("usuarioId") Long usuarioId);
}
