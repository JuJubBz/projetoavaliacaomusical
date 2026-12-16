package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.entity.CodigoVerificacao;
import br.edu.ifba.riffreview.entity.FinalidadeCodigo;
import br.edu.ifba.riffreview.exception.CodigoVerificacaoException;
import br.edu.ifba.riffreview.exception.MuitasTentativasException;
import br.edu.ifba.riffreview.repository.CodigoVerificacaoRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Códigos de 4 dígitos enviados por e-mail (cadastro e recuperação de senha).
 *
 * Regras:
 * - gerado com SecureRandom; vale 10 minutos; uso único;
 * - 5 tentativas erradas invalidam o código;
 * - um novo pedido só depois de 60 segundos, e no máximo 5 por hora para o mesmo e-mail e finalidade;
 * - pedir um novo invalida o anterior;
 * - no banco fica só o HMAC-SHA256 de "finalidade:email:codigo". Um hash simples de 4 dígitos
 *   seria descoberto testando as 10 mil combinações; com a chave do servidor (CODIGO_SECRET,
 *   ou JWT_SECRET se ela faltar), quem lê só o banco não consegue.
 *
 * As tentativas erradas precisam ficar gravadas mesmo com a exceção, por isso o noRollbackFor.
 */
@Service
public class CodigoVerificacaoService implements CodigoVerificacaoIService {

    public static final int VALIDADE_MINUTOS = 10;
    public static final int INTERVALO_REENVIO_SEGUNDOS = 60;
    public static final int VALIDADE_TOKEN_MINUTOS = 15;
    static final int MAX_TENTATIVAS = 5;
    static final int MAX_CODIGOS_POR_HORA = 5;

    private static final Logger log = LoggerFactory.getLogger(CodigoVerificacaoService.class);
    private static final Pattern QUATRO_DIGITOS = Pattern.compile("\\d{4}");
    private static final int TAMANHO_MINIMO_CHAVE = 32;

    private final CodigoVerificacaoRepository repository;
    private final SecretKeySpec chave;
    private final SecureRandom aleatorio = new SecureRandom();

    public CodigoVerificacaoService(CodigoVerificacaoRepository repository,
                                    @Value("${riffreview.codigos.segredo:}") String segredo) {
        this.repository = repository;
        this.chave = new SecretKeySpec(criarChave(segredo), "HmacSHA256");
    }

    @Override
    @Transactional(noRollbackFor = MuitasTentativasException.class)
    public CodigoGerado gerar(String email, FinalidadeCodigo finalidade) {
        String emailNormal = normalizar(email);
        LocalDateTime agora = LocalDateTime.now();

        repository.findFirstByEmailAndFinalidadeOrderByCriadoEmDesc(emailNormal, finalidade).ifPresent(ultimo -> {
            long passados = Duration.between(ultimo.getCriadoEm(), agora).toSeconds();
            if (passados < INTERVALO_REENVIO_SEGUNDOS) {
                throw new MuitasTentativasException("Aguarde " + (INTERVALO_REENVIO_SEGUNDOS - passados)
                        + " segundos para pedir um novo código.");
            }
        });
        if (repository.countByEmailAndFinalidadeAndCriadoEmAfter(emailNormal, finalidade, agora.minusHours(1))
                >= MAX_CODIGOS_POR_HORA) {
            throw new MuitasTentativasException("Você pediu muitos códigos. Tente de novo daqui a uma hora.");
        }

        repository.invalidarAtivos(emailNormal, finalidade, agora);
        repository.apagarCriadosAntesDe(agora.minusDays(1));

        String codigo = String.format("%04d", aleatorio.nextInt(10_000));
        CodigoVerificacao novo = new CodigoVerificacao();
        novo.setEmail(emailNormal);
        novo.setFinalidade(finalidade);
        novo.setCodigoHash(hashDoCodigo(emailNormal, finalidade, codigo));
        novo.setTentativas(0);
        novo.setCriadoEm(agora);
        novo.setExpiraEm(agora.plusMinutes(VALIDADE_MINUTOS));
        CodigoVerificacao salvo = repository.save(novo);
        return new CodigoGerado(salvo.getId(), codigo);
    }

    @Override
    @Transactional(noRollbackFor = {CodigoVerificacaoException.class, MuitasTentativasException.class})
    public void confirmar(String email, FinalidadeCodigo finalidade, String codigo) {
        conferir(normalizar(email), finalidade, codigo);
    }

    @Override
    @Transactional(noRollbackFor = {CodigoVerificacaoException.class, MuitasTentativasException.class})
    public String confirmarRecuperacao(String email, String codigo) {
        CodigoVerificacao registro = conferir(normalizar(email), FinalidadeCodigo.RECUPERACAO_SENHA, codigo);
        byte[] bytes = new byte[32];
        aleatorio.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        registro.setTokenHash(sha256(token));
        registro.setTokenExpiraEm(LocalDateTime.now().plusMinutes(VALIDADE_TOKEN_MINUTOS));
        repository.save(registro);
        return token;
    }

    @Override
    @Transactional
    public void consumirTokenRedefinicao(String email, String token) {
        String emailNormal = normalizar(email);
        CodigoVerificacao registro = (token == null || token.isBlank())
                ? null
                : repository.findByTokenHash(sha256(token)).orElse(null);
        if (registro == null
                || registro.getFinalidade() != FinalidadeCodigo.RECUPERACAO_SENHA
                || !registro.getEmail().equals(emailNormal)
                || registro.getTokenUsadoEm() != null) {
            throw new CodigoVerificacaoException("Este pedido de troca de senha não vale mais. Peça um novo código.");
        }
        LocalDateTime agora = LocalDateTime.now();
        if (registro.getTokenExpiraEm() == null || agora.isAfter(registro.getTokenExpiraEm())) {
            throw new CodigoVerificacaoException("O prazo para criar a nova senha acabou. Peça um novo código.");
        }
        registro.setTokenUsadoEm(agora);
        repository.save(registro);
    }

    @Override
    @Transactional
    public void descartar(Long id) {
        if (id != null) repository.deleteById(id);
    }

    /** Valida o código e marca como usado. As mensagens não dizem se o e-mail tem conta. */
    private CodigoVerificacao conferir(String email, FinalidadeCodigo finalidade, String codigo) {
        if (codigo == null || !QUATRO_DIGITOS.matcher(codigo.trim()).matches()) {
            throw new CodigoVerificacaoException("Digite os 4 números do código.");
        }
        CodigoVerificacao registro = repository.findFirstByEmailAndFinalidadeOrderByCriadoEmDesc(email, finalidade)
                .orElseThrow(() -> new CodigoVerificacaoException("Código incorreto ou expirado. Peça um novo código."));

        if (registro.getUsadoEm() != null) {
            throw new CodigoVerificacaoException("Este código já foi usado. Peça um novo código.");
        }
        if (registro.getInvalidadoEm() != null) {
            if (registro.getTentativas() >= MAX_TENTATIVAS) {
                throw new MuitasTentativasException("Você errou o código " + MAX_TENTATIVAS
                        + " vezes. Peça um novo código.");
            }
            throw new CodigoVerificacaoException("Código incorreto ou expirado. Peça um novo código.");
        }

        LocalDateTime agora = LocalDateTime.now();
        if (agora.isAfter(registro.getExpiraEm())) {
            registro.setInvalidadoEm(agora);
            repository.save(registro);
            throw new CodigoVerificacaoException("Este código expirou. Peça um novo código.");
        }

        String esperado = registro.getCodigoHash();
        String recebido = hashDoCodigo(email, finalidade, codigo.trim());
        // Comparação em tempo constante: o tempo de resposta não revela quantos caracteres batem
        if (!MessageDigest.isEqual(esperado.getBytes(StandardCharsets.US_ASCII), recebido.getBytes(StandardCharsets.US_ASCII))) {
            int tentativas = registro.getTentativas() + 1;
            registro.setTentativas(tentativas);
            if (tentativas >= MAX_TENTATIVAS) {
                registro.setInvalidadoEm(agora);
                repository.save(registro);
                throw new MuitasTentativasException("Você errou o código " + MAX_TENTATIVAS
                        + " vezes. Peça um novo código.");
            }
            repository.save(registro);
            int restantes = MAX_TENTATIVAS - tentativas;
            throw new CodigoVerificacaoException("Código incorreto. Você ainda tem " + restantes
                    + (restantes == 1 ? " tentativa." : " tentativas."));
        }

        registro.setUsadoEm(agora);
        return repository.save(registro);
    }

    static String normalizar(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }

    String hashDoCodigo(String email, FinalidadeCodigo finalidade, String codigo) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(chave);
            byte[] resultado = mac.doFinal((finalidade.name() + ":" + email + ":" + codigo).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(resultado);
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("HMAC-SHA256 indisponível", ex);
        }
    }

    private static String sha256(String valor) {
        try {
            byte[] resultado = MessageDigest.getInstance("SHA-256").digest(valor.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(resultado);
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("SHA-256 indisponível", ex);
        }
    }

    private static byte[] criarChave(String segredo) {
        if (segredo != null && segredo.getBytes(StandardCharsets.UTF_8).length >= TAMANHO_MINIMO_CHAVE) {
            return segredo.getBytes(StandardCharsets.UTF_8);
        }
        // Sem chave: os códigos pendentes deixam de valer se o servidor reiniciar (duram 10 minutos mesmo)
        log.warn("CODIGO_SECRET e JWT_SECRET ausentes ou curtos. Usando uma chave temporária para os códigos por e-mail.");
        byte[] aleatoria = new byte[32];
        new SecureRandom().nextBytes(aleatoria);
        return aleatoria;
    }
}
