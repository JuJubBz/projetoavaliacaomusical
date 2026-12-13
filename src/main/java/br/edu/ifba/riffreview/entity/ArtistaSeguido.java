package br.edu.ifba.riffreview.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/** RF25 · Um usuário seguindo um artista. O par (usuario, artista) não se repete. */
@Entity
@Table(name = "artistas_seguidos",
        uniqueConstraints = @UniqueConstraint(name = "uk_artistas_seguidos_par", columnNames = {"usuario_id", "artista_id"}))
@Getter
@Setter
@NoArgsConstructor
public class ArtistaSeguido {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "artista_id", nullable = false)
    private Artista artista;

    @Column(name = "criado_em", nullable = false)
    private LocalDateTime criadoEm = LocalDateTime.now();

    public ArtistaSeguido(Usuario usuario, Artista artista) {
        this.usuario = usuario;
        this.artista = artista;
    }
}
