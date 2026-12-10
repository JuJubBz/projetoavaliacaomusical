package br.edu.ifba.riffreview.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Entidade Obra: representa uma Música, Álbum ou registro de Artista avaliável.
 * Guarda a URL da capa e do trecho de áudio (preview de 30s do Deezer) tocado ao abrir o card.
 */
@Entity
@Table(name = "obras")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Obra {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 160)
    private String titulo;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TipoObra tipo;

    @Column(nullable = false, length = 80)
    private String genero;

    private Integer anoLancamento;

    @Column(length = 500)
    private String capaUrl;

    /** URL do trecho de áudio (30s preview) reproduzido ao abrir o card. */
    @Column(length = 500)
    private String trechoAudioUrl;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "artista_id", nullable = false)
    private Artista artista;

    @Column(name = "deezer_id")
    private Long deezerId;

    public Obra(Long id, String titulo, TipoObra tipo, String genero, Integer anoLancamento,
                String capaUrl, String trechoAudioUrl, Artista artista) {
        this(id, titulo, tipo, genero, anoLancamento, capaUrl, trechoAudioUrl, artista, null);
    }
}
