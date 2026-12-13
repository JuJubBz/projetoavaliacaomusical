package br.edu.ifba.riffreview.repository;

import br.edu.ifba.riffreview.entity.ArtistaSeguido;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ArtistaSeguidoRepository extends JpaRepository<ArtistaSeguido, Long> {

    boolean existsByUsuarioIdAndArtistaId(Long usuarioId, Long artistaId);

    Optional<ArtistaSeguido> findByUsuarioIdAndArtistaId(Long usuarioId, Long artistaId);

    @Query("select a from ArtistaSeguido a join fetch a.artista where a.usuario.id = :usuarioId order by a.criadoEm desc")
    List<ArtistaSeguido> listarDoUsuario(@Param("usuarioId") Long usuarioId);

    long countByArtistaId(Long artistaId);

    @Modifying
    @Query("delete from ArtistaSeguido a where a.usuario.id = :usuarioId")
    int apagarDoUsuario(@Param("usuarioId") Long usuarioId);
}
