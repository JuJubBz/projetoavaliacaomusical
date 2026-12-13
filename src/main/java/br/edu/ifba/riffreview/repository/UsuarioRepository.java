package br.edu.ifba.riffreview.repository;

import br.edu.ifba.riffreview.entity.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {

    Optional<Usuario> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    List<Usuario> findByNomeContainingIgnoreCase(String nome);

    List<Usuario> findByNomeContainingIgnoreCaseOrNomeExibicaoContainingIgnoreCase(String nome, String nomeExibicao);

    boolean existsByNomeUsuario(String nomeUsuario);

    boolean existsByNomeUsuarioAndIdNot(String nomeUsuario, Long id);

    /** Candidatos da busca: o filtro final pelo nome público fica no BuscaService. */
    @Query("""
            select u from Usuario u
            where lower(u.nome) like lower(concat('%', :q, '%'))
               or lower(u.nomeExibicao) like lower(concat('%', :q, '%'))
               or lower(u.nomeUsuario) like lower(concat('%', :q, '%'))
            """)
    List<Usuario> buscarCandidatos(@Param("q") String q);
}
