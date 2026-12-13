package br.edu.ifba.riffreview.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.time.LocalDateTime;

/**
 * RF21 e RF22 · Comentário em uma avaliação. Respostas têm "pai" e só existe um nível:
 * responder uma resposta cria outra resposta no mesmo comentário principal.
 * Excluir o comentário (ou a avaliação) apaga respostas e curtidas junto (ON DELETE CASCADE).
 */
@Entity
@Table(name = "comentarios")
@Getter
@Setter
@NoArgsConstructor
public class Comentario {

    public static final int LIMITE_TEXTO = 500;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "avaliacao_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Avaliacao avaliacao;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "autor_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Usuario autor;

    /** Comentário principal que esta resposta responde. Nulo = comentário principal. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pai_id")
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Comentario pai;

    @Column(nullable = false, length = LIMITE_TEXTO)
    private String texto;

    @Column(name = "criado_em", nullable = false)
    private LocalDateTime criadoEm = LocalDateTime.now();

    /** Preenchido quando o autor edita: o front mostra "· editado". */
    @Column(name = "editado_em")
    private LocalDateTime editadoEm;
}
