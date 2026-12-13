package br.edu.ifba.riffreview.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.time.LocalDateTime;

/** RF23 · Curtida de uma pessoa em um comentário. O par (usuario, comentario) não se repete. */
@Entity
@Table(name = "curtidas_comentario",
        uniqueConstraints = @UniqueConstraint(name = "uk_curtidas_comentario_par",
                columnNames = {"usuario_id", "comentario_id"}))
@Getter
@Setter
@NoArgsConstructor
public class CurtidaComentario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Usuario usuario;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "comentario_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Comentario comentario;

    @Column(name = "criado_em", nullable = false)
    private LocalDateTime criadoEm = LocalDateTime.now();

    public CurtidaComentario(Usuario usuario, Comentario comentario) {
        this.usuario = usuario;
        this.comentario = comentario;
    }
}
