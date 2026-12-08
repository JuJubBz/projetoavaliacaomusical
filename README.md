# RiffReview

Plataforma web de avaliações musicais. Cada opinião sobre uma música, álbum ou artista vira um card, exibido numa grade de alturas variadas no estilo do Pinterest.

> Status: em planejamento. Este repositório ainda não tem código; o README descreve a proposta e a estrutura de telas.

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

A definir.

<!-- Preencher quando a stack estiver escolhida: front-end, back-end, banco de dados e a API de dados musicais (precisa fornecer trechos de áudio). -->

## Autor

[Anriu](https://github.com/Anriu)
