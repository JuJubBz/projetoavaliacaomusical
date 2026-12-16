package br.edu.ifba.riffreview.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;

/**
 * Libera o @Async. Usado no e-mail de recuperação de senha: a resposta da API sai na hora,
 * exista ou não a conta, e o tempo de resposta não denuncia quais e-mails estão cadastrados.
 */
@Configuration
@EnableAsync
public class AsyncConfig {
}
