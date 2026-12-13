package br.edu.ifba.riffreview.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.time.LocalDateTime;

/**
 * RF19 e RF20 · Voto de uma pessoa em uma avaliação.
 * Um voto por grupo: trocar de "Útil" para "Não útil" atualiza a mesma linha.
 * Se a avaliação for excluída, o banco apaga os votos junto (ON DELETE CASCADE).
 */
@Entity
@Table(name = "votos_avaliacao",
        uniqueConstraints = @UniqueConstraint(name = "uk_votos_avaliacao_grupo",
                columnNames = {"usuario_id", "avaliacao_id", "grupo"}))
@Getter
@Setter
@NoArgsConstructor
public class VotoAvaliacao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Usuario usuario;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "avaliacao_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Avaliacao avaliacao;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private GrupoVoto grupo;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TipoVoto tipo;

    @Column(name = "criado_em", nullable = false)
    private LocalDateTime criadoEm = LocalDateTime.now();

    public VotoAvaliacao(Usuario usuario, Avaliacao avaliacao, TipoVoto tipo) {
        this.usuario = usuario;
        this.avaliacao = avaliacao;
        definirTipo(tipo);
    }

    /** Troca o voto mantendo o grupo certo. */
    public void definirTipo(TipoVoto tipo) {
        this.tipo = tipo;
        this.grupo = tipo.getGrupo();
    }
}
