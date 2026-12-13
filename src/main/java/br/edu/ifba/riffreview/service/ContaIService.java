package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.UsuarioResponseDTO;

/** RF07 · Gerenciar conta: e-mail, senha e exclusão, sempre confirmados com a senha atual. */
public interface ContaIService {

    UsuarioResponseDTO alterarEmail(Long usuarioLogadoId, String novoEmail, String senhaAtual);

    void alterarSenha(Long usuarioLogadoId, String senhaAtual, String novaSenha);

    void excluirConta(Long usuarioLogadoId, String senha);
}
