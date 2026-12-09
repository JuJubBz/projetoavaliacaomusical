package br.edu.ifba.riffreview.repository;

import br.edu.ifba.riffreview.entity.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/** Repositório JPA para perfis pessoais (usuarios). */
@Repository
public interface UsuarioRepository extends JpaRepository<Usuario, Long> {

    boolean existsByEmail(String email);

    Optional<Usuario> findByEmailIgnoreCase(String email);

    List<Usuario> findByNomeContainingIgnoreCase(String nome);
}
