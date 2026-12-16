package br.edu.ifba.riffreview.config;

import br.edu.ifba.riffreview.repository.ArtistaRepository;
import br.edu.ifba.riffreview.repository.ObraRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Corrige um dado salvo por engano: a importação de artistas do Deezer gravava a palavra
 * "Artista" como gênero da obra e do artista. Ao iniciar, troca por "Música" (o valor provisório
 * de quem não tem gênero conhecido). Rodar de novo não muda nada, porque não sobra o que trocar.
 */
@Component
@RequiredArgsConstructor
public class CorrecaoGeneros implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(CorrecaoGeneros.class);

    private final ObraRepository obraRepository;
    private final ArtistaRepository artistaRepository;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        int obras = obraRepository.trocarGenero("Artista", "Música");
        int artistas = artistaRepository.trocarGenero("Artista", "Música");
        if (obras + artistas > 0) {
            log.info("Gênero \"Artista\" corrigido para \"Música\" em {} obra(s) e {} artista(s).", obras, artistas);
        }
    }
}
