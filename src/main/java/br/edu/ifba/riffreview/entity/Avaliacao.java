package br.edu.ifba.riffreview.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Entidade Avaliacao: representa cada card da grade estilo Pinterest do RiffReview.
 * Contém nota (1 a 5 estrelas), texto da opinião, contagem de curtidas/votos, autor e obra.
 */
@Entity
@Table(name = "avaliacoes")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Avaliacao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Nota de 1 a 5 estrelas. */
    @Column(nullable = false)
    private Integer nota;

    /** Texto da opinião exibido em trecho no card e completo no modal Card aberto. */
    @Column(nullable = false, length = 1500)
    private String texto;

    /** Quantidade de curtidas/votos recebidos no card. */
    @Column(nullable = false)
    private Integer curtidas = 0;

    @Column(nullable = false)
    private LocalDateTime criadoEm = LocalDateTime.now();

    /** Imagem própria do card (upload). Nula = o card usa a capa da obra. */
    @Column(name = "imagem_url", length = 300)
    private String imagemUrl;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "autor_id", nullable = false)
    private Usuario autor;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "obra_id", nullable = false)
    private Obra obra;
}
