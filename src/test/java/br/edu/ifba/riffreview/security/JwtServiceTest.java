package br.edu.ifba.riffreview.security;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Testes unitários do JwtService (sem subir o Spring).
 */
class JwtServiceTest {

    private static final String CHAVE = "chave-de-teste-com-mais-de-32-caracteres-123";

    @Test
    void tokenGeradoDevolveOMesmoUsuario() {
        JwtService jwt = new JwtService(CHAVE, 24);
        String token = jwt.gerarToken(42L);
        assertEquals(42L, jwt.validarToken(token).orElseThrow());
    }

    @Test
    void tokenAlteradoOuDeOutraChaveEhRecusado() {
        JwtService jwt = new JwtService(CHAVE, 24);
        JwtService outro = new JwtService("outra-chave-de-teste-tambem-com-32-caracteres", 24);
        String token = jwt.gerarToken(7L);

        assertTrue(jwt.validarToken(token + "x").isEmpty());
        assertTrue(outro.validarToken(token).isEmpty());
        assertTrue(jwt.validarToken("nao-e-um-token").isEmpty());
    }

    @Test
    void tokenExpiradoEhRecusado() {
        JwtService jwt = new JwtService(CHAVE, -1);
        String token = jwt.gerarToken(1L);
        assertTrue(jwt.validarToken(token).isEmpty());
    }
}
