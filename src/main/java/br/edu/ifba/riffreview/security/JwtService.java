package br.edu.ifba.riffreview.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Arrays;
import java.util.Date;
import java.util.Optional;

/**
 * Gera e valida os tokens JWT do login (RNF10).
 * O token guarda o id do usuário no campo "sub" e vale pelo tempo definido em
 * riffreview.jwt.expiracao-horas. A assinatura usa HMAC-SHA256 com a chave do .env (JWT_SECRET).
 */
@Service
public class JwtService {

    private static final Logger log = LoggerFactory.getLogger(JwtService.class);
    private static final int TAMANHO_MINIMO_CHAVE = 32;

    private final SecretKey chave;
    private final Duration validade;

    @Autowired
    public JwtService(
            @Value("${riffreview.jwt.secret:}") String segredo,
            @Value("${riffreview.jwt.expiracao-horas:24}") long expiracaoHoras,
            @Value("${spring.profiles.active:}") String perfisAtivos) {
        boolean producao = Arrays.stream(perfisAtivos.split(","))
                .map(String::trim)
                .anyMatch("prod"::equalsIgnoreCase);
        this.chave = criarChave(segredo, producao);
        this.validade = Duration.ofHours(expiracaoHoras);
    }

    /** Construtor simples mantido para testes unitários e uso fora do Spring. */
    public JwtService(String segredo, long expiracaoHoras) {
        this(segredo, expiracaoHoras, "");
    }

    /** Cria um token para o usuário informado. */
    public String gerarToken(Long usuarioId) {
        Instant agora = Instant.now();
        return Jwts.builder()
                .subject(String.valueOf(usuarioId))
                .issuedAt(Date.from(agora))
                .expiration(Date.from(agora.plus(validade)))
                .signWith(chave)
                .compact();
    }

    /** Devolve o id do usuário se o token for válido e não tiver expirado. */
    public Optional<Long> validarToken(String token) {
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(chave)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
            return Optional.of(Long.valueOf(claims.getSubject()));
        } catch (JwtException | IllegalArgumentException ex) {
            return Optional.empty();
        }
    }

    /** Tempo de validade do token, em segundos (vai na resposta do login). */
    public long getValidadeEmSegundos() {
        return validade.toSeconds();
    }

    private static SecretKey criarChave(String segredo, boolean producao) {
        if (segredo != null && segredo.getBytes(StandardCharsets.UTF_8).length >= TAMANHO_MINIMO_CHAVE) {
            return Keys.hmacShaKeyFor(segredo.getBytes(StandardCharsets.UTF_8));
        }
        if (producao) {
            throw new IllegalStateException("Em produção, configure JWT_SECRET com pelo menos 32 bytes.");
        }
        // Sem chave configurada (ex.: testes ou primeira execução): gera uma aleatória.
        // Os tokens deixam de valer quando o servidor reinicia.
        log.warn("JWT_SECRET ausente ou com menos de {} caracteres. Usando uma chave temporária; "
                + "os logins vão expirar quando o servidor reiniciar.", TAMANHO_MINIMO_CHAVE);
        byte[] aleatoria = new byte[64];
        new SecureRandom().nextBytes(aleatoria);
        return Keys.hmacShaKeyFor(aleatoria);
    }
}
