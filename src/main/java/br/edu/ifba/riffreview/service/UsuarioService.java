package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.LoginRequestDTO;
import br.edu.ifba.riffreview.dto.UsuarioRequestDTO;
import br.edu.ifba.riffreview.dto.UsuarioResponseDTO;
import br.edu.ifba.riffreview.dto.UsuarioUpdateRequestDTO;
import br.edu.ifba.riffreview.entity.Usuario;
import br.edu.ifba.riffreview.exception.ConflitoException;
import br.edu.ifba.riffreview.exception.RecursoNaoEncontradoException;
import br.edu.ifba.riffreview.mapper.UsuarioMapper;
import br.edu.ifba.riffreview.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Regras de negócio de Usuário e Perfil Pessoal.
 */
@Service
@RequiredArgsConstructor
public class UsuarioService implements UsuarioIService {

    private static final Logger log = LoggerFactory.getLogger(UsuarioService.class);

    private final UsuarioRepository usuarioRepository;
    private final UsuarioMapper usuarioMapper;

    @Override
    @Transactional(readOnly = true)
    public List<UsuarioResponseDTO> findAll() {
        return usuarioMapper.toResponseList(usuarioRepository.findAll());
    }

    @Override
    @Transactional(readOnly = true)
    public UsuarioResponseDTO findById(Long id) {
        return usuarioMapper.toResponse(buscarOuFalhar(id));
    }

    @Override
    @Transactional
    public UsuarioResponseDTO save(UsuarioRequestDTO dto) {
        String emailNormalizado = dto.email().trim().toLowerCase();
        if (usuarioRepository.existsByEmail(emailNormalizado)) {
            throw new ConflitoException("E-mail já cadastrado: " + dto.email());
        }
        log.info("Cadastrando usuário {}", emailNormalizado);
        Usuario salvo = usuarioRepository.save(usuarioMapper.toEntity(dto));
        return usuarioMapper.toResponse(salvo);
    }

    @Override
    @Transactional
    public UsuarioResponseDTO update(UsuarioUpdateRequestDTO dto) {
        Usuario existente = buscarOuFalhar(dto.id());
        String emailNormalizado = dto.email().trim().toLowerCase();

        usuarioRepository.findByEmailIgnoreCase(emailNormalizado)
                .filter(outro -> !outro.getId().equals(existente.getId()))
                .ifPresent(outro -> {
                    throw new ConflitoException("E-mail já cadastrado: " + dto.email());
                });

        usuarioMapper.updateEntity(existente, dto);
        return usuarioMapper.toResponse(usuarioRepository.save(existente));
    }

    @Override
    @Transactional
    public void delete(Long id) {
        usuarioRepository.delete(buscarOuFalhar(id));
    }

    @Override
    @Transactional(readOnly = true)
    public UsuarioResponseDTO login(LoginRequestDTO dto) {
        Usuario usuario = usuarioRepository.findByEmailIgnoreCase(dto.email().trim())
                .orElseThrow(() -> new RecursoNaoEncontradoException("Nenhuma conta encontrada para o e-mail: " + dto.email()));
        return usuarioMapper.toResponse(usuario);
    }

    private Usuario buscarOuFalhar(Long id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário não encontrado: " + id));
    }
}
