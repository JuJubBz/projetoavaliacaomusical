package br.edu.ifba.riffreview.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * RF24 · Uma pessoa seguindo outra. Quando as duas se seguem, são amigas.
 * O par (seguidor, seguido) não se repete.
 */
@Entity
@Table(name = "seguidores",
        uniqueConstraints = @UniqueConstraint(name = "uk_seguidores_par", columnNames = {"seguidor_id", "seguido_id"}))
@Getter
@Setter
@NoArgsConstructor
public class Seguidor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Quem segue. */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "seguidor_id", nullable = false)
    private Usuario seguidor;

    /** Quem é seguido. */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "seguido_id", nullable = false)
    private Usuario seguido;

    @Column(name = "criado_em", nullable = false)
    private LocalDateTime criadoEm = LocalDateTime.now();

    public Seguidor(Usuario seguidor, Usuario seguido) {
        this.seguidor = seguidor;
        this.seguido = seguido;
    }
}
