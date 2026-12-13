package br.edu.ifba.riffreview.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.time.LocalDateTime;

/**
 * Imagem enviada por um usuário (foto de perfil ou imagem de avaliação), guardada no
 * próprio banco (coluna bytea). Fica disponível em GET /api/imagens/{id}.
 * Se o dono excluir a conta, o banco apaga as imagens junto (ON DELETE CASCADE).
 */
@Entity
@Table(name = "imagens")
@Getter
@Setter
@NoArgsConstructor
public class Imagem {

    /** UUID: não dá para adivinhar o endereço das imagens de outras pessoas trocando um número. */
    @Id
    @Column(length = 36)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "dono_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Usuario dono;

    /** image/jpeg, image/png ou image/webp (descoberto pelos bytes do arquivo, não pelo nome). */
    @Column(name = "tipo_conteudo", nullable = false, length = 30)
    private String tipoConteudo;

    @Column(nullable = false)
    private long tamanho;

    @Column(nullable = false)
    private byte[] conteudo;

    @Column(name = "criado_em", nullable = false)
    private LocalDateTime criadoEm = LocalDateTime.now();
}
