package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.dto.CodigoEnviadoResponseDTO;
import br.edu.ifba.riffreview.dto.TokenRedefinicaoResponseDTO;

/** Confirmação de e-mail no cadastro e recuperação de senha por código. */
public interface AutenticacaoEmailIService {

    CodigoEnviadoResponseDTO enviarCodigoCadastro(String email);

    /** Sempre responde igual, tenha ou não conta com o e-mail. */
    CodigoEnviadoResponseDTO solicitarRecuperacaoSenha(String email);

    TokenRedefinicaoResponseDTO verificarCodigoRecuperacao(String email, String codigo);

    void redefinirSenha(String email, String tokenRedefinicao, String novaSenha);
}
