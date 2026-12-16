package br.edu.ifba.riffreview.service;

import br.edu.ifba.riffreview.entity.Avaliacao;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** Partes da busca e dos filtros de avaliações que não dependem do banco. */
class AvaliacaoBuscaTest {

    @Test
    void curingasDoLikeViramTextoComum() {
        assertEquals("100\\%", AvaliacaoService.escaparLike("100%"));
        assertEquals("rosa\\_neon", AvaliacaoService.escaparLike("rosa_neon"));
        assertEquals("a\\\\b", AvaliacaoService.escaparLike("a\\b"));
    }

    @Test
    void termoEGeneroSaoComparadosSemEspacosEMaiusculas() {
        assertEquals("angela roro", AvaliacaoService.normalizar("  Angela RoRo "));
        assertEquals("", AvaliacaoService.normalizar(null));
    }

    @Test
    void soMaisVotadasLigaAOrdemPorVotosUteis() {
        assertEquals(1, AvaliacaoService.maisVotadas("mais_votadas"));
        assertEquals(1, AvaliacaoService.maisVotadas("MAIS_VOTADAS"));
        assertEquals(0, AvaliacaoService.maisVotadas("recentes"));
        assertEquals(0, AvaliacaoService.maisVotadas(null));
    }

    @Test
    void mantemAOrdemDecididaPelaConsulta() {
        Avaliacao a1 = new Avaliacao();
        a1.setId(1L);
        Avaliacao a2 = new Avaliacao();
        a2.setId(2L);
        Avaliacao a3 = new Avaliacao();
        a3.setId(3L);
        // O banco devolve em outra ordem; o serviço refaz a ordem dos ids
        List<Avaliacao> ordenadas = AvaliacaoService.ordenarComoOsIds(List.of(3L, 1L, 2L), List.of(a1, a2, a3));
        assertEquals(List.of(3L, 1L, 2L), ordenadas.stream().map(Avaliacao::getId).toList());
    }
}
