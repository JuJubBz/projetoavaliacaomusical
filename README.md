# RiffReview

Plataforma web de avaliações musicais. Cada opinião sobre uma música, álbum ou artista vira um card, exibido numa grade de alturas variadas no estilo do Pinterest.

> Status: MVP estruturado (Backend Spring Boot + Frontend React Mobile First). O repositório contém a API REST refatorada e todas as telas do fluxo em React prontas para evolução da equipe.

## Diferenciais

- **Cards em vez de lista.** Cada avaliação mostra capa, nota de 1 a 5 estrelas, trecho da opinião e autor.
- **Card que toca.** Ao abrir um card, toca um trecho da música avaliada.
- **Mais opiniões no mesmo lugar.** O card aberto mostra outras avaliações da mesma música, álbum ou artista, com atalho para avaliar também.
- **Recomendações.** Para quem está logado, o Início sugere avaliações com base nas curtidas anteriores.
- **Perfil centrado nos cards.** O perfil mostra o gosto da pessoa, mas o destaque são as avaliações que ela publicou.
- **Login só quando precisa.** O visitante navega livremente; o login aparece num popup apenas quando ele tenta gravar algo.

## Telas

| Tela | O que faz |
| --- | --- |
| Início | Apresenta o site e mostra cards recentes e bem votados. Visitante tem rolagem limitada; logado tem rolagem infinita, recomendações e atalho para avaliar. |
| Card aberto | Popup grande no computador, tela inteira no celular. Texto completo, votos, trecho da música, botão "Avaliar também" e mais avaliações da mesma obra. |
| Explorar | Grade de cards com filtros por tipo, gênero, nota e ordem. |
| Busca | Barra no topo. Encontra perfis pessoais, artistas, álbuns e músicas. |
| Perfil pessoal | Resumo do gosto, artistas, álbuns e músicas favoritos e, abaixo, todas as avaliações do usuário. É o mesmo para o dono e para quem chega pela busca. |
| Perfil do artista | Abas Visão geral, Álbuns e Músicas, cada item com nota média e avaliações. |
| Criar avaliação | Escolher a obra, dar a nota, escrever o texto e publicar. |
| Popup de login | Aparece quando um visitante tenta avaliar, curtir ou votar. Depois do login, a ação continua de onde parou. |

## Fluxo de telas

```
Início ──┬── Explorar ──────────┐
         ├── clicar num card ───┼──> Card aberto ──┬── avaliar ──> Criar avaliação ──(sem login)──> Popup de login
         │                      │                  └── autor/artista ──┐
         └── Busca ─────────────┴── perfil encontrado ─────────────────┴──> Perfil pessoal / Perfil do artista
```

Caminhos principais:

1. **Ler:** Início → card aberto → mais avaliações da mesma obra.
2. **Pesquisar:** Busca → perfil do artista → álbum ou música → card aberto.
3. **Avaliar:** card aberto ou botão Avaliar → popup de login (se visitante) → Criar avaliação → publicar → card novo no perfil pessoal.

## Visitante e usuário logado

Ler e pesquisar é livre. Tudo que grava algo no banco pede login.

| Ação | Visitante | Logado |
| --- | --- | --- |
| Ver cards no Início | Sim, rolagem limitada | Sim, rolagem infinita e recomendações |
| Abrir card e ouvir o trecho | Sim | Sim |
| Explorar e filtrar | Sim | Sim |
| Pesquisar perfis pessoais e artistas | Sim | Sim |
| Avaliar música, álbum ou artista | Popup de login | Sim |
| Curtir ou votar num card | Popup de login | Sim |
| Editar perfil e avaliações próprias | Não | Sim |

## Identidade visual

- Verde `#15803D` como destaque (botões, estrelas, item ativo)
- Branco nas superfícies e nos cards
- Preto `#111111` nos textos
- Interface responsiva: grade de 5 colunas no computador e 2 no celular, com barra de navegação inferior no celular

## Tecnologias

- **Back-end:** Java 25 (LTS), Spring Boot 4.2, Spring Web MVC, Spring Data JPA, Bean Validation, Lombok e PostgreSQL. O H2 está disponível como dependência, mas a configuração padrão usa PostgreSQL.
- **Front-end:** React 19, Vite, JavaScript (ES Modules), HTML5 e CSS3 puro com abordagem **Mobile First**.

## O que foi implementado

### Back-end (`src/main/java/br/edu/ifba/riffreview`)
- **Entidades e Repositórios:** `Usuario`, `Artista`, `Obra` (`MUSICA`, `ALBUM`, `ARTISTA`) e `Avaliacao`.
- **DTOs, Mappers e Services:** separação em camadas com tratamento centralizado de erros (`GlobalExceptionHandler` + `ApiError`) e CORS liberado para `http://localhost:5173`.
- **Endpoints principais:**
  - `GET/POST/PUT/DELETE /api/avaliacoes` e `POST /api/avaliacoes/{id}/curtir`
  - `GET /api/artistas` e `GET /api/artistas/{id}`
  - `GET /api/obras` e `GET /api/obras/{id}`
  - `GET /api/busca?q=...`
  - `GET/POST/PUT/DELETE /api/usuarios` e `POST /api/usuarios/login`
  - `POST /api/auth/cadastro/codigo`, `POST /api/auth/senha/codigo`, `POST /api/auth/senha/verificar` e `POST /api/auth/senha/redefinir` (códigos por e-mail)


### Front-end (`src/`)
- **Estilos e Tokens (`src/styles/`):** `tokens.css` e `global.css` seguindo a paleta (`#15803D`, `#FFFFFF`, `#111111`), com suporte a tema claro/escuro (`TemaContext`).
- **Serviços e Contextos:** `src/services/api.js`, `src/services/dados.js`, `AuthContext.jsx` (controle de visitante vs logado com continuação da ação após login) e `SocialContext.jsx` (seguidores, amigos, votos e comentários).
- **Componentes (`src/components/`):** `Header` (com sugestões ao digitar), `BottomNav`, `MasonryGrid`, `ReviewCard`, `CardModal` (Card aberto com player Deezer e comentários), `BotaoSeguir` e `LoginModal`.
- **Páginas (`src/pages/`):** `HomePage`, `ExplorePage`, `SearchPage` (com abas e busca inline no celular), `ProfilePage` (com contagens de seguidores, seguindo, amigos e amigos em comum), `ArtistPage` (com botão seguir artista), `WorkPage`, `CreateReviewPage`, `ConfiguracoesPage`, `TermosPage` (Termos de Uso e Política de Privacidade - LGPD) e telas de `Auth` (`CadastroPage` com confirmação do e-mail, `LoginPage`, `RecuperarSenhaPage`, `OnboardingPage`).

## Como executar

### Opção rápida (Windows)
Dê um duplo clique no arquivo **`iniciar-riffreview.bat`** na raiz do projeto. Ele inicia automaticamente o back-end (`http://localhost:8080`) e o front-end (`http://localhost:5173`) em janelas separadas.

### Opção manual
1. **Back-end:** `./mvnw.cmd spring-boot:run`
2. **Front-end:** `npm install` (na primeira vez) e `npm run dev`

### Configuração do banco e do JWT

O back-end lê `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` e `JWT_SECRET` do ambiente ou do arquivo `.env` na raiz. Um modelo sem credenciais está em `.env.example`. A configuração padrão conecta ao PostgreSQL local em `localhost:5432/riffreview`.

No perfil local, se `JWT_SECRET` estiver vazio, o back-end gera uma chave temporária e os tokens deixam de valer quando o servidor reinicia. Em produção, ative `SPRING_PROFILES_ACTIVE=prod` e configure `JWT_SECRET` com pelo menos 32 bytes; a API não inicia sem essa chave.

### Envio de e-mails (confirmação do cadastro e recuperação de senha)

Os códigos de 4 dígitos saem de `reviewriff@gmail.com` pelo SMTP do Gmail. A senha não fica no código: configure no `.env` (ou nas variáveis do servidor):

```
MAIL_USERNAME=reviewriff@gmail.com
MAIL_PASSWORD=<senha de app do Google, 16 letras sem espaços>
```

Para gerar a senha de app: entre na conta `reviewriff@gmail.com`, ative a **Verificação em duas etapas** em https://myaccount.google.com/security e depois crie uma senha em https://myaccount.google.com/apppasswords (nome sugerido: "RiffReview"). Sem `MAIL_PASSWORD`, o cadastro pela API não consegue enviar o código e responde 502.

Regras dos códigos: 4 dígitos gerados com `SecureRandom`, válidos por 10 minutos, uso único, 5 tentativas erradas por código, um novo pedido a cada 60 segundos e no máximo 5 por hora por e-mail. No banco (tabela `codigos_verificacao`) fica só o HMAC-SHA256 do código, com a chave `CODIGO_SECRET` (ou `JWT_SECRET`, se ela faltar). O código de cadastro não vale para recuperar senha, e vice-versa. Na recuperação, a API responde igual para e-mails com e sem conta.

As listagens de avaliações retornam até 20 itens por chamada por padrão. Use os parâmetros `page` (a partir de 0) e `size` (1 a 100) para avançar. As respostas incluem os cabeçalhos `X-Has-Next`, `X-Total-Elements`, `X-Total-Pages`, `X-Page` e `X-Size`.
