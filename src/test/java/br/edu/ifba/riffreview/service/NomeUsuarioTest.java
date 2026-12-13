package br.edu.ifba.riffreview.service;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** Nome de usuário gerado no cadastro (não precisa de banco). */
class NomeUsuarioTest {

    @Test
    void tiraAcentosEspacosEMaiusculas() {
        assertEquals("juliafreitas", UsuarioService.sugerirNomeUsuario("Júlia Freitas"));
    }

    @Test
    void cortaEm20Caracteres() {
        assertEquals(20, UsuarioService.sugerirNomeUsuario("Maria Aparecida da Conceição Santos").length());
    }

    @Test
    void nomeCurtoGanhaComplemento() {
        assertEquals("aluser", UsuarioService.sugerirNomeUsuario("Al"));
    }
}
