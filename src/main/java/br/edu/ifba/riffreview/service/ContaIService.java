package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.CodigoEnviadoResponseDTO;
import br.edu.ifba.riffreview.dto.UsuarioResponseDTO;

/** RF07 · Gerenciar conta: nome, e-mail, senha e exclusão. Nada muda sem senha (e o e-mail, sem código). */
public interface ContaIService {

    /** Confere a senha e manda um código para o novo e-mail. O e-mail ainda não muda. */
    CodigoEnviadoResponseDTO solicitarTrocaEmail(Long usuarioLogadoId, String novoEmail, String senhaAtual);

    /** Com o código certo, troca o e-mail. */
    UsuarioResponseDTO confirmarTrocaEmail(Long usuarioLogadoId, String novoEmail, String codigo);

    /** Troca o nome do cadastro, confirmando com a senha atual. */
    UsuarioResponseDTO alterarNome(Long usuarioLogadoId, String novoNome, String senhaAtual);

    void alterarSenha(Long usuarioLogadoId, String senhaAtual, String novaSenha);

    void excluirConta(Long usuarioLogadoId, String senha);
}
