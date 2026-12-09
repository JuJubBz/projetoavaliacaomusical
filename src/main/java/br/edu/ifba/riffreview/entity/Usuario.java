package br.edu.ifba.riffreview.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Entidade Usuario (perfil pessoal no RiffReview).
 * Nunca deve ser exposta diretamente nos controllers; a comunicação usa DTOs.
 */
@Entity
@Table(name = "usuarios")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String nome;

    @Column(nullable = false, unique = true, length = 150)
    private String email;

    /** Resumo curto do gosto musical exibido no topo do Perfil pessoal. */
    @Column(length = 400)
    private String bio;

    /** Lista resumida (separada por vírgula) dos artistas favoritos para exibição no perfil. */
    @Column(length = 300)
    private String artistasFavoritos;

    /** Lista resumida dos álbuns favoritos para exibição no perfil. */
    @Column(length = 300)
    private String albunsFavoritos;

    /** Lista resumida das músicas favoritas para exibição no perfil. */
    @Column(length = 300)
    private String musicasFavoritas;
}
