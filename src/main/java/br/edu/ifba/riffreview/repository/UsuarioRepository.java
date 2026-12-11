package br.edu.ifba.riffreview.repository;

import br.edu.ifba.riffreview.entity.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {

    Optional<Usuario> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    List<Usuario> findByNomeContainingIgnoreCase(String nome);

    List<Usuario> findByNomeContainingIgnoreCaseOrNomeExibicaoContainingIgnoreCase(String nome, String nomeExibicao);
}
