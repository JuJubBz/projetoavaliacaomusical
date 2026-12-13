package br.edu.ifba.riffreview.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "usuarios")
@Getter
@Setter
@NoArgsConstructor
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String nome;

    @Column(nullable = false, unique = true, length = 180)
    private String email;

    @JsonIgnore
    @Column(name = "senha_hash", length = 120)
    private String senhaHash;

    /** Nome mostrado para os outros (cards, perfil, comentários). Vazio = usa o nome do cadastro. */
    @Column(name = "nome_exibicao", length = 60)
    private String nomeExibicao;

    /** @ do perfil (ex.: "jubez"). Único; gerado no cadastro a partir do nome e editável depois. */
    @Column(name = "nome_usuario", unique = true, length = 20)
    private String nomeUsuario;

    /** Foto de perfil: link de imagem ou imagem pequena em data URL (o front reduz para 256 px). */
    @Column(name = "foto_url", columnDefinition = "TEXT")
    private String fotoUrl;

    @Column(length = 400)
    private String bio;

    /** Gêneros preferidos separados por vírgula (ex.: "Rock,MPB"). */
    @Column(length = 300)
    private String generos;

    @Column(name = "artistas_favoritos", length = 300)
    private String artistasFavoritos;

    @Column(name = "albuns_favoritos", length = 300)
    private String albunsFavoritos;

    @Column(name = "musicas_favoritas", length = 300)
    private String musicasFavoritas;

    @Column(name = "termos_aceitos_em")
    private LocalDateTime termosAceitosEm;

    @Column(name = "versao_termos_aceitos", length = 20)
    private String versaoTermosAceitos;

    @JsonIgnore
    @Column(name = "tentativas_falhas_login", nullable = false)
    private Integer tentativasFalhasLogin = 0;

    @JsonIgnore
    @Column(name = "bloqueado_ate")
    private LocalDateTime bloqueadoAte;

    @Column(name = "criado_em", nullable = false)
    private LocalDateTime criadoEm = LocalDateTime.now();

    /** Nome público: o nome de exibição, ou o nome do cadastro enquanto a pessoa não escolheu um. */
    public String getNomePublico() {
        return nomeExibicao == null || nomeExibicao.isBlank() ? nome : nomeExibicao;
    }
}
