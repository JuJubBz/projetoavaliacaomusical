package br.edu.ifba.riffreview.service;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

/** A palavra "Artista" que vinha da busca de artistas do Deezer não pode virar gênero. */
class GeneroDeezerTest {

    @Test
    void artistaEVazioNaoSaoGenero() {
        assertNull(DeezerService.generoReal("Artista"));
        assertNull(DeezerService.generoReal(" artista "));
        assertNull(DeezerService.generoReal(""));
        assertNull(DeezerService.generoReal(null));
    }

    @Test
    void generoDeVerdadePassaSemEspacos() {
        assertEquals("Metal", DeezerService.generoReal(" Metal "));
    }
}
