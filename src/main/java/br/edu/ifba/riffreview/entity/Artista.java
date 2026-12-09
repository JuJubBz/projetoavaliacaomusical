package br.edu.ifba.riffreview.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Entidade Artista: alimenta o Perfil do Artista (Visão geral, Álbuns e Músicas)
 * e os resultados de Busca.
 */
@Entity
@Table(name = "artistas")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Artista {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String nome;

    @Column(nullable = false, length = 80)
    private String genero;

    @Column(length = 800)
    private String biografia;

    @Column(length = 500)
    private String fotoUrl;
}
