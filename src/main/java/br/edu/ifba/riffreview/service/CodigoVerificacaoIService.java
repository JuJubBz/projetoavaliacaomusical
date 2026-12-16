package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.entity.FinalidadeCodigo;

public interface CodigoVerificacaoIService {

    /** Código recém-criado: o id serve para descartá-lo se o e-mail não sair. */
    record CodigoGerado(Long id, String codigo) {
    }

    /** Cria um código novo e invalida os anteriores do mesmo e-mail e finalidade. */
    CodigoGerado gerar(String email, FinalidadeCodigo finalidade);

    /** Confere o código e marca como usado. Lança exceção se estiver errado, vencido ou já usado. */
    void confirmar(String email, FinalidadeCodigo finalidade, String codigo);

    /** Recuperação de senha: confere o código e devolve um token de uso único para trocar a senha. */
    String confirmarRecuperacao(String email, String codigo);

    /** Gasta o token da recuperação. Lança exceção se for inválido, vencido ou já usado. */
    void consumirTokenRedefinicao(String email, String token);

    /** Apaga um código cujo e-mail não pôde ser enviado (a pessoa pode pedir outro na hora). */
    void descartar(Long id);
}
