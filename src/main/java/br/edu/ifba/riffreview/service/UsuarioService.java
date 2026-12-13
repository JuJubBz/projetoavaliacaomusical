package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.UsuarioLoginRequestDTO;
import br.edu.ifba.riffreview.dto.UsuarioPublicoDTO;
import br.edu.ifba.riffreview.dto.UsuarioRequestDTO;
import br.edu.ifba.riffreview.dto.UsuarioResponseDTO;
import br.edu.ifba.riffreview.dto.UsuarioUpdateRequestDTO;
import br.edu.ifba.riffreview.entity.Usuario;
import br.edu.ifba.riffreview.exception.RecursoNaoEncontradoException;
import br.edu.ifba.riffreview.exception.AcessoNegadoException;
import br.edu.ifba.riffreview.exception.RegraNegocioException;
import br.edu.ifba.riffreview.mapper.UsuarioMapper;
import br.edu.ifba.riffreview.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Regras de negocio de usuarios, autenticacao com BCrypt (RNF07),
 * politica de senha (RNF08), protecao contra forca bruta (RNF09) e aceite LGPD (RF34).
 */
@Service
@RequiredArgsConstructor
public class UsuarioService implements UsuarioIService {

    private static final String VERSAO_TERMOS_ATUAL = "1.0";
    private static final int MAX_TENTATIVAS_LOGIN = 5;
    private static final int MINUTOS_BLOQUEIO = 15;

    private final UsuarioRepository usuarioRepository;
    private final UsuarioMapper usuarioMapper;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional(readOnly = true)
    public List<UsuarioPublicoDTO> findAll() {
        return usuarioMapper.toPublicoList(usuarioRepository.findAll());
    }

    @Override
    @Transactional(readOnly = true)
    public UsuarioPublicoDTO findById(Long id) {
        return usuarioMapper.toPublico(buscarOuFalhar(id));
    }

    @Override
    @Transactional(readOnly = true)
    public UsuarioResponseDTO findMe(Long usuarioLogadoId) {
        return usuarioMapper.toResponse(buscarOuFalhar(usuarioLogadoId));
    }

    private Usuario buscarOuFalhar(Long id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário não encontrado: " + id));
    }

    @Override
    @Transactional
    public UsuarioResponseDTO cadastrar(UsuarioRequestDTO dto) {
        if (!Boolean.TRUE.equals(dto.aceitarTermos())) {
            throw new RegraNegocioException(
                    "Você precisa aceitar os Termos de Uso e a Política de Privacidade (LGPD) para criar sua conta.");
        }

        String emailNormalizado = dto.email().trim().toLowerCase();
        if (usuarioRepository.existsByEmailIgnoreCase(emailNormalizado)) {
            throw new RegraNegocioException("Já existe uma conta cadastrada com este e-mail.");
        }

        validarPoliticaSenha(dto.senha());

        Usuario novo = new Usuario();
        novo.setNome(dto.nome().trim());
        novo.setEmail(emailNormalizado);
        novo.setSenhaHash(passwordEncoder.encode(dto.senha()));
        novo.setBio(limparTexto(dto.bio()));
        novo.setArtistasFavoritos(limparTexto(dto.artistasFavoritos()));
        novo.setAlbunsFavoritos(limparTexto(dto.albunsFavoritos()));
        novo.setMusicasFavoritas(limparTexto(dto.musicasFavoritas()));
        novo.setTermosAceitosEm(LocalDateTime.now());
        novo.setVersaoTermosAceitos(VERSAO_TERMOS_ATUAL);
        novo.setTentativasFalhasLogin(0);
        novo.setCriadoEm(LocalDateTime.now());

        return usuarioMapper.toResponse(usuarioRepository.save(novo));
    }

    @Override
    @Transactional(noRollbackFor = RegraNegocioException.class)
    public UsuarioResponseDTO login(UsuarioLoginRequestDTO dto) {
        String emailNormalizado = dto.email().trim().toLowerCase();
        Usuario usuario = usuarioRepository.findByEmailIgnoreCase(emailNormalizado)
                .orElseThrow(() -> new RegraNegocioException("E-mail ou senha inválidos."));

        LocalDateTime agora = LocalDateTime.now();
        if (usuario.getBloqueadoAte() != null && usuario.getBloqueadoAte().isAfter(agora)) {
            long minutosRestantes = Math.max(1, Duration.between(agora, usuario.getBloqueadoAte()).toMinutes() + 1);
            throw new RegraNegocioException(
                    "Acesso temporariamente bloqueado após 5 tentativas incorretas. Tente novamente em "
                            + minutosRestantes + " minuto(s).");
        }

        if (usuario.getSenhaHash() == null || !passwordEncoder.matches(dto.senha(), usuario.getSenhaHash())) {
            int tentativas = (usuario.getTentativasFalhasLogin() == null ? 0 : usuario.getTentativasFalhasLogin()) + 1;
            if (tentativas >= MAX_TENTATIVAS_LOGIN) {
                usuario.setTentativasFalhasLogin(0);
                usuario.setBloqueadoAte(agora.plusMinutes(MINUTOS_BLOQUEIO));
                usuarioRepository.save(usuario);
                throw new RegraNegocioException(
                        "Você atingiu 5 tentativas incorretas. Acesso bloqueado por 15 minutos.");
            }
            usuario.setTentativasFalhasLogin(tentativas);
            usuarioRepository.save(usuario);
            throw new RegraNegocioException("E-mail ou senha inválidos.");
        }

        if ((usuario.getTentativasFalhasLogin() != null && usuario.getTentativasFalhasLogin() > 0)
                || usuario.getBloqueadoAte() != null) {
            usuario.setTentativasFalhasLogin(0);
            usuario.setBloqueadoAte(null);
            usuarioRepository.save(usuario);
        }

        return usuarioMapper.toResponse(usuario);
    }

    @Override
    @Transactional
    public UsuarioResponseDTO update(UsuarioUpdateRequestDTO dto, Long usuarioLogadoId) {
        // O id do corpo precisa ser o mesmo do token: ninguém edita o perfil de outra pessoa
        if (usuarioLogadoId == null || !usuarioLogadoId.equals(dto.id())) {
            throw new AcessoNegadoException("Você só pode editar o seu próprio perfil.");
        }
        Usuario existente = usuarioRepository.findById(dto.id())
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário não encontrado: " + dto.id()));

        existente.setNome(dto.nome().trim());
        // null = o front antigo não mandou o campo; mantém o que já estava salvo
        if (dto.nomeExibicao() != null) {
            existente.setNomeExibicao(limparTexto(dto.nomeExibicao()));
        }
        existente.setBio(limparTexto(dto.bio()));
        existente.setArtistasFavoritos(limparTexto(dto.artistasFavoritos()));
        existente.setAlbunsFavoritos(limparTexto(dto.albunsFavoritos()));
        existente.setMusicasFavoritas(limparTexto(dto.musicasFavoritas()));

        return usuarioMapper.toResponse(usuarioRepository.save(existente));
    }

    private void validarPoliticaSenha(String senha) {
        if (senha == null || senha.length() < 8) {
            throw new RegraNegocioException("A senha deve ter no mínimo 8 caracteres.");
        }
        boolean temLetra = senha.chars().anyMatch(Character::isLetter);
        boolean temNumero = senha.chars().anyMatch(Character::isDigit);
        if (!temLetra || !temNumero) {
            throw new RegraNegocioException("A senha deve conter pelo menos uma letra e um número.");
        }
    }

    private String limparTexto(String valor) {
        return valor == null ? "" : valor.trim();
    }
}
