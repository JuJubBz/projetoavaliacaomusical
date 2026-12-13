package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.UsuarioResponseDTO;
import br.edu.ifba.riffreview.entity.Usuario;
import br.edu.ifba.riffreview.exception.ConflitoException;
import br.edu.ifba.riffreview.exception.RecursoNaoEncontradoException;
import br.edu.ifba.riffreview.exception.RegraNegocioException;
import br.edu.ifba.riffreview.mapper.UsuarioMapper;
import br.edu.ifba.riffreview.repository.ArtistaSeguidoRepository;
import br.edu.ifba.riffreview.repository.AvaliacaoRepository;
import br.edu.ifba.riffreview.repository.ComentarioRepository;
import br.edu.ifba.riffreview.repository.CurtidaComentarioRepository;
import br.edu.ifba.riffreview.repository.SeguidorRepository;
import br.edu.ifba.riffreview.repository.UsuarioRepository;
import br.edu.ifba.riffreview.repository.VotoAvaliacaoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * RF07 · Gerenciar conta. Toda ação pede a senha atual: quem pegou o computador
 * de alguém logado não consegue trocar o e-mail nem apagar a conta.
 * A senha errada devolve 400 (e não 401), para o front não tratar como sessão vencida.
 */
@Service
@RequiredArgsConstructor
public class ContaService implements ContaIService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final UsuarioMapper usuarioMapper;
    private final SeguidorRepository seguidorRepository;
    private final ArtistaSeguidoRepository artistaSeguidoRepository;
    private final VotoAvaliacaoRepository votoRepository;
    private final CurtidaComentarioRepository curtidaComentarioRepository;
    private final ComentarioRepository comentarioRepository;
    private final AvaliacaoRepository avaliacaoRepository;

    @Override
    @Transactional
    public UsuarioResponseDTO alterarEmail(Long usuarioLogadoId, String novoEmail, String senhaAtual) {
        Usuario usuario = buscarConfirmandoSenha(usuarioLogadoId, senhaAtual);
        String email = novoEmail.trim().toLowerCase();
        if (email.equalsIgnoreCase(usuario.getEmail())) {
            throw new RegraNegocioException("Esse já é o seu e-mail.");
        }
        if (usuarioRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflitoException("Já existe uma conta com este e-mail.");
        }
        usuario.setEmail(email);
        return usuarioMapper.toResponse(usuarioRepository.save(usuario));
    }

    @Override
    @Transactional
    public void alterarSenha(Long usuarioLogadoId, String senhaAtual, String novaSenha) {
        Usuario usuario = buscarConfirmandoSenha(usuarioLogadoId, senhaAtual);
        UsuarioService.validarPoliticaSenha(novaSenha);
        if (passwordEncoder.matches(novaSenha, usuario.getSenhaHash())) {
            throw new RegraNegocioException("A nova senha precisa ser diferente da atual.");
        }
        usuario.setSenhaHash(passwordEncoder.encode(novaSenha));
        usuarioRepository.save(usuario);
    }

    /**
     * Apaga a conta e tudo o que é dela. A ordem importa por causa das chaves estrangeiras:
     * primeiro o que aponta para o usuário, depois o usuário. Votos, comentários e curtidas
     * de outras pessoas nas avaliações e comentários apagados saem pelo ON DELETE CASCADE.
     */
    @Override
    @Transactional
    public void excluirConta(Long usuarioLogadoId, String senha) {
        Usuario usuario = buscarConfirmandoSenha(usuarioLogadoId, senha);
        Long id = usuario.getId();
        seguidorRepository.apagarDoUsuario(id);
        artistaSeguidoRepository.apagarDoUsuario(id);
        votoRepository.apagarDoUsuario(id);
        curtidaComentarioRepository.apagarDoUsuario(id);
        comentarioRepository.apagarDoAutor(id);
        avaliacaoRepository.apagarDoAutor(id);
        usuarioRepository.delete(usuario);
    }

    private Usuario buscarConfirmandoSenha(Long usuarioId, String senha) {
        Usuario usuario = usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário não encontrado: " + usuarioId));
        if (senha == null || usuario.getSenhaHash() == null || !passwordEncoder.matches(senha, usuario.getSenhaHash())) {
            throw new RegraNegocioException("Senha atual incorreta.");
        }
        return usuario;
    }
}
