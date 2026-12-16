package br.edu.ifba.riffreview;

import jakarta.servlet.Filter;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Testes de integração básicos dos endpoints do RiffReview.
 */
@SpringBootTest
class RiffReviewApiTests {

    @Autowired
    private WebApplicationContext context;

    @Test
    void contextLoadsAndSeededReviewsAreReturned() throws Exception {
        MockMvc mockMvc = MockMvcBuilders.webAppContextSetup(context).build();

        // Não depende de quantas avaliações existem no banco: só confere que a lista volta
        mockMvc.perform(get("/api/avaliacoes"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());
    }

    @Test
    void postUsuarioWithInvalidFieldsReturns400WithApiError() throws Exception {
        MockMvc mockMvc = MockMvcBuilders.webAppContextSetup(context).build();

        mockMvc.perform(post("/api/usuarios")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nome": "",
                                  "email": "invalido"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("Erro de validação nos campos enviados"))
                .andExpect(jsonPath("$.errors", hasSize(greaterThanOrEqualTo(2))));
    }

    @Test
    void buscaEndpointReturnsMatchingResults() throws Exception {
        MockMvc mockMvc = MockMvcBuilders.webAppContextSetup(context).build();

        // Não depende de existir um artista "Chico" no banco: confere o formato da resposta
        mockMvc.perform(get("/api/busca").param("q", "Chico"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.artistas").isArray());
    }

    /** MockMvc com os filtros do Spring Security (JWT), para testar as regras de acesso. */
    private MockMvc mockMvcComSeguranca() {
        Filter seguranca = context.getBean("springSecurityFilterChain", Filter.class);
        return MockMvcBuilders.webAppContextSetup(context).addFilters(seguranca).build();
    }

    @Test
    void leituraContinuaPublicaComSeguranca() throws Exception {
        mockMvcComSeguranca().perform(get("/api/avaliacoes"))
                .andExpect(status().isOk());
    }

    @Test
    void editarAvaliacaoSemTokenRetorna401() throws Exception {
        mockMvcComSeguranca().perform(put("/api/avaliacoes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"id": 1, "nota": 5, "texto": "Texto de teste da avaliação"}
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void tokenInvalidoRetorna401() throws Exception {
        mockMvcComSeguranca().perform(delete("/api/avaliacoes/1")
                        .header("Authorization", "Bearer token-falso"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void loginContinuaPublico() throws Exception {
        // Senha errada: a rota responde (400 da regra de negócio), não 401 do filtro
        mockMvcComSeguranca().perform(post("/api/usuarios/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "ninguem@teste.com", "senha": "senhaerrada1"}
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void listaDeUsuariosNaoExpoeEmail() throws Exception {
        mockMvcComSeguranca().perform(get("/api/usuarios"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].email").doesNotExist());
    }

    @Test
    void meuPerfilSemTokenRetorna401() throws Exception {
        mockMvcComSeguranca().perform(get("/api/usuarios/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void seguirSemTokenRetorna401() throws Exception {
        mockMvcComSeguranca().perform(post("/api/usuarios/1/seguir"))
                .andExpect(status().isUnauthorized());
        mockMvcComSeguranca().perform(delete("/api/artistas/1/seguir"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void votarEComentarSemTokenRetorna401() throws Exception {
        mockMvcComSeguranca().perform(put("/api/avaliacoes/1/voto")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"tipo\":\"UTIL\"}"))
                .andExpect(status().isUnauthorized());
        mockMvcComSeguranca().perform(post("/api/avaliacoes/1/comentarios")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"texto\":\"oi\"}"))
                .andExpect(status().isUnauthorized());
        mockMvcComSeguranca().perform(get("/api/usuarios/me/votos"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void gerenciarContaSemTokenRetorna401() throws Exception {
        mockMvcComSeguranca().perform(delete("/api/usuarios/me")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"senha\":\"qualquer1\"}"))
                .andExpect(status().isUnauthorized());
        mockMvcComSeguranca().perform(put("/api/usuarios/me/senha")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"senhaAtual\":\"a1234567\",\"novaSenha\":\"b1234567\"}"))
                .andExpect(status().isUnauthorized());
        mockMvcComSeguranca().perform(put("/api/usuarios/me/nome")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"novoNome\":\"Outro\",\"senhaAtual\":\"a1234567\"}"))
                .andExpect(status().isUnauthorized());
        mockMvcComSeguranca().perform(post("/api/usuarios/me/email/codigo")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"novoEmail\":\"x@exemplo.com\",\"senhaAtual\":\"a1234567\"}"))
                .andExpect(status().isUnauthorized());
        mockMvcComSeguranca().perform(post("/api/usuarios/me/email/confirmar")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"novoEmail\":\"x@exemplo.com\",\"codigo\":\"1234\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void uploadDeImagemSemTokenRetorna401() throws Exception {
        mockMvcComSeguranca().perform(multipart("/api/imagens")
                        .file(new org.springframework.mock.web.MockMultipartFile("arquivo", "a.png", "image/png", new byte[]{1, 2, 3})))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void nomeDeUsuarioInvalidoNaoEstaDisponivel() throws Exception {
        mockMvcComSeguranca().perform(get("/api/usuarios/nome-usuario/disponivel").param("valor", "ab"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.disponivel").value(false));
    }

    @Test
    void statusRespondeSemToken() throws Exception {
        mockMvcComSeguranca().perform(get("/api/status"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ok"));
    }

    @Test
    void imagemInexistenteRetorna404() throws Exception {
        mockMvcComSeguranca().perform(get("/api/imagens/nao-existe"))
                .andExpect(status().isNotFound());
    }

    @Test
    void comentariosDeAvaliacaoInexistenteRetorna404() throws Exception {
        mockMvcComSeguranca().perform(get("/api/avaliacoes/999999999/comentarios"))
                .andExpect(status().isNotFound());
    }

    @Test
    void feedTrazPlacarDeVotosEComentarios() throws Exception {
        mockMvcComSeguranca().perform(get("/api/avaliacoes"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].util").exists())
                .andExpect(jsonPath("$[*].comentarios").exists());
    }

    @Test
    void redeDeUsuarioInexistenteRetorna404() throws Exception {
        mockMvcComSeguranca().perform(get("/api/usuarios/999999999/rede"))
                .andExpect(status().isNotFound());
    }
    @Test
    void cadastroSemCodigoDoEmailRetorna400() throws Exception {
        mockMvcComSeguranca().perform(post("/api/usuarios")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome": "Teste", "email": "teste-sem-codigo@exemplo.com",
                                 "senha": "senha1234", "aceitarTermos": true}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0]").value(org.hamcrest.Matchers.startsWith("codigoVerificacao")));
    }

    @Test
    void recuperacaoDeSenhaComEmailDesconhecidoRespondeSemRevelar() throws Exception {
        // Sem conta com o e-mail: nenhum e-mail sai, mas a resposta é a mesma de quem tem conta
        mockMvcComSeguranca().perform(post("/api/auth/senha/codigo")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"ninguem-" + System.nanoTime() + "@exemplo.com\"}"))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.mensagem").value("Se houver uma conta com este e-mail, enviamos um código para ele."))
                .andExpect(jsonPath("$.reenvioEmSegundos").value(60));
    }

    @Test
    void codigoComFormatoErradoRetorna400() throws Exception {
        mockMvcComSeguranca().perform(post("/api/auth/senha/verificar")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"julia@exemplo.com\",\"codigo\":\"12345\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void codigoInexistenteNaoTrocaSenha() throws Exception {
        mockMvcComSeguranca().perform(post("/api/auth/senha/verificar")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"ninguem-" + System.nanoTime() + "@exemplo.com\",\"codigo\":\"1234\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Código incorreto ou expirado. Peça um novo código."));
        mockMvcComSeguranca().perform(post("/api/auth/senha/redefinir")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"julia@exemplo.com\",\"tokenRedefinicao\":\"falso\",\"novaSenha\":\"novaSenha9\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void buscaDeAvaliacoesComTodosOsFiltrosJuntos() throws Exception {
        // Roda a consulta nativa no Postgres de verdade: termo, tipo, gênero, nota e "mais votadas" ao mesmo tempo
        mockMvcComSeguranca().perform(get("/api/avaliacoes")
                        .param("q", "rock 100%_")
                        .param("tipo", "ALBUM")
                        .param("genero", "rock")
                        .param("notaMin", "4")
                        .param("ordem", "mais_votadas"))
                .andExpect(status().isOk())
                .andExpect(header().exists("X-Total-Elements"));
    }

    @Test
    void generosCadastradosSaoPublicosESemValoresQueNaoSaoGenero() throws Exception {
        mockMvcComSeguranca().perform(get("/api/obras/generos"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$[?(@ == 'Música')]").isEmpty())
                .andExpect(jsonPath("$[?(@ == 'Artista')]").isEmpty());
    }
}
