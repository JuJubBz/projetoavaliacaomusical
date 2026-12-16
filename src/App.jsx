import { useCallback, useEffect, useState } from 'react';
import { BottomNav } from './components/BottomNav/BottomNav';
import { CardModal } from './components/CardModal/CardModal';
import { usePresenca } from './hooks/usePresenca';
import { useConexao } from './hooks/useConexao';
import { AvisoConexao } from './components/AvisoConexao/AvisoConexao';
import { Header } from './components/Header/Header';
import { LoginModal } from './components/LoginModal/LoginModal';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificacoesProvider } from './context/NotificacoesContext';
import { SocialProvider, useSocial } from './context/SocialContext';
import { TemaProvider } from './context/TemaContext';
import { UiProvider, useUi } from './context/UiContext';
import { ArtistPage } from './pages/ArtistPage/ArtistPage';
import { CadastroPage } from './pages/Auth/CadastroPage';
import { LoginPage } from './pages/Auth/LoginPage';
import { OnboardingPage } from './pages/Auth/OnboardingPage';
import { RecuperarSenhaPage } from './pages/Auth/RecuperarSenhaPage';
import { ConfiguracoesPage } from './pages/ConfiguracoesPage/ConfiguracoesPage';
import { ConnectionsPage } from './pages/ConnectionsPage/ConnectionsPage';
import { CreateReviewPage } from './pages/CreateReviewPage/CreateReviewPage';
import { ExplorePage } from './pages/ExplorePage/ExplorePage';
import { HomePage } from './pages/HomePage/HomePage';
import { NotificationsPage } from './pages/NotificationsPage/NotificationsPage';
import { ProfilePage } from './pages/ProfilePage/ProfilePage';
import { SearchPage } from './pages/SearchPage/SearchPage';
import { TermosPage } from './pages/TermosPage/TermosPage';
import { WorkPage } from './pages/WorkPage/WorkPage';
import * as dados from './services/dados';

/** Telas de conta: sem cabeçalho e sem barra inferior (layout próprio, A1 a A9). */
const PAGINAS_DE_CONTA = ['cadastro', 'entrar', 'recuperar-senha', 'onboarding'];
/** Parâmetros numéricos que vão para a URL. */
const PARAMS_NUMERICOS = ['userId', 'artistaId', 'obraId', 'avaliacaoId'];

function lerEstadoDaUrl() {
  const sp = new URLSearchParams(window.location.search);
  const params = {};
  PARAMS_NUMERICOS.forEach((nome) => {
    if (sp.get(nome)) params[nome] = Number(sp.get(nome));
  });
  if (sp.get('termo')) params.termo = sp.get('termo');
  if (sp.get('secao')) params.secao = sp.get('secao');
  const cardId = sp.get('card') ? Number(sp.get('card')) : null;
  return { rota: { pagina: sp.get('pagina') || 'inicio', params }, cardId };
}

function sincronizarUrl(rota, cardId = null, replace = false) {
  const url = new URL(window.location.href);
  url.search = '';
  if (rota.pagina && rota.pagina !== 'inicio') url.searchParams.set('pagina', rota.pagina);
  [...PARAMS_NUMERICOS, 'termo', 'secao'].forEach((nome) => {
    if (rota.params?.[nome]) url.searchParams.set(nome, String(rota.params[nome]));
  });
  if (cardId) url.searchParams.set('card', String(cardId));
  const destino = `${url.pathname}${url.search}`;
  if (replace) window.history.replaceState({}, '', destino);
  else window.history.pushState({}, '', destino);
}

/**
 * Componente raiz do RiffReview.
 * Cuida da navegação sincronizada com a URL (?pagina=...&card=...), do card aberto (C1)
 * e do popup de login (A6). Quem acabou de criar conta é levado ao onboarding.
 */
function RiffReviewApp() {
  const { usuario } = useAuth();
  const { perfil } = useSocial();
  const [rota, setRota] = useState(() => lerEstadoDaUrl().rota);
  // { avaliacao, lista, focarComentarios }
  const [card, setCard] = useState(null);
  const [versaoFeed, setVersaoFeed] = useState(0);
  const { avisar } = useUi();
  const { versao: versaoConexao } = useConexao();

  // O servidor voltou depois de uma queda: recarrega as telas com os dados do banco
  useEffect(() => {
    if (versaoConexao === 0) return;
    setVersaoFeed((v) => v + 1);
    avisar('Conectado ao servidor de novo.');
  }, [versaoConexao]); // eslint-disable-line react-hooks/exhaustive-deps

  const carregarCardDaUrl = useCallback((cardId) => {
    if (!cardId) {
      setCard(null);
      return;
    }
    dados
      .buscarAvaliacao(cardId)
      .then((avaliacao) => setCard({ avaliacao, lista: [] }))
      .catch(() => {
        setCard(null);
        sincronizarUrl(lerEstadoDaUrl().rota, null, true);
      });
  }, []);

  // Card compartilhado por link (?card=ID) e botões Voltar/Avançar do navegador
  useEffect(() => {
    carregarCardDaUrl(lerEstadoDaUrl().cardId);
    const voltar = () => {
      const { rota: novaRota, cardId } = lerEstadoDaUrl();
      setRota(novaRota);
      carregarCardDaUrl(cardId);
    };
    window.addEventListener('popstate', voltar);
    return () => window.removeEventListener('popstate', voltar);
  }, [carregarCardDaUrl]);

  const navegar = useCallback((pagina, params = {}) => {
    const novaRota = { pagina, params };
    setRota(novaRota);
    setCard(null);
    sincronizarUrl(novaRota);
    window.scrollTo({ top: 0 });
  }, []);

  const abrirCard = useCallback(
    (avaliacao, opcoes = {}) => {
      setCard((atual) => ({
        avaliacao,
        lista: opcoes.lista || atual?.lista || [],
        focarComentarios: Boolean(opcoes.comentarios),
      }));
      sincronizarUrl(rota, avaliacao.id);
    },
    [rota],
  );

  const fecharCard = useCallback(() => {
    setCard(null);
    sincronizarUrl(rota, null);
  }, [rota]);

  const atualizarFeed = () => setVersaoFeed((v) => v + 1);
  const irParaPerfil = (userId) => navegar('perfil', { userId });
  const avaliarObra = (obraId, obraInicial) => navegar('criar', { obraId, obraInicial });

  // Ao fechar, o card fica mais um instante na tela para sair com animação
  const cardNaTela = usePresenca(card);

  // Vizinhos na grade de onde o card foi aberto (setas do C1)
  const indice = card ? card.lista.findIndex((a) => a.id === card.avaliacao.id) : -1;
  const anterior = indice > 0 ? card.lista[indice - 1] : null;
  const proxima = indice >= 0 && indice < card.lista.length - 1 ? card.lista[indice + 1] : null;

  // Conta nova que ainda não passou pelo onboarding
  const precisaOnboarding = Boolean(usuario && perfil?.onboardingConcluido === false);
  let pagina = precisaOnboarding ? 'onboarding' : rota.pagina;
  if (usuario && !precisaOnboarding && PAGINAS_DE_CONTA.includes(pagina)) pagina = 'inicio';
  if (!usuario && ['onboarding', 'criar', 'configuracoes', 'notificacoes'].includes(pagina)) pagina = 'entrar';

  const renderPagina = () => {
    switch (pagina) {
      case 'cadastro':
        return <CadastroPage navegar={navegar} />;
      case 'entrar':
        return <LoginPage navegar={navegar} />;
      case 'recuperar-senha':
        return <RecuperarSenhaPage navegar={navegar} />;
      case 'onboarding':
        return <OnboardingPage navegar={navegar} />;
      case 'explorar':
        return <ExplorePage onAbrirCard={abrirCard} versaoFeed={versaoFeed} />;
      case 'busca':
        return (
          <SearchPage
            termoBusca={rota.params.termo}
            onBuscar={(termo) => navegar('busca', { termo })}
            onIrParaPerfil={irParaPerfil}
            onIrParaArtista={(artistaId) => navegar('artista', { artistaId })}
            onIrParaObra={(obraId) => navegar('obra', { obraId })}
            onAvaliarObra={avaliarObra}
            onAbrirCard={abrirCard}
          />
        );
      case 'perfil':
        return (
          <ProfilePage userId={rota.params.userId} onAbrirCard={abrirCard} navegar={navegar} versaoFeed={versaoFeed} />
        );
      case 'conexoes':
        return (
          <ConnectionsPage
            userId={rota.params.userId || usuario?.id}
            abaInicial={rota.params.secao}
            navegar={navegar}
          />
        );
      case 'notificacoes':
        return <NotificationsPage navegar={navegar} onAbrirCard={abrirCard} />;
      case 'artista':
        return (
          <ArtistPage
            artistaId={rota.params.artistaId}
            onAbrirCard={abrirCard}
            onIrParaObra={(obraId) => navegar('obra', { obraId })}
            onAvaliarObra={(obraId) => navegar('criar', { obraId })}
            versaoFeed={versaoFeed}
          />
        );
      case 'obra':
        return (
          <WorkPage
            obraId={rota.params.obraId}
            onAbrirCard={abrirCard}
            onIrParaArtista={(artistaId) => navegar('artista', { artistaId })}
            onAvaliarObra={avaliarObra}
            versaoFeed={versaoFeed}
          />
        );
      case 'termos':
        return <TermosPage secao={rota.params.secao} navegar={navegar} />;
      case 'configuracoes':
        return <ConfiguracoesPage secao={rota.params.secao} navegar={navegar} />;
      case 'criar':
        return (
          <CreateReviewPage
            key={rota.params.avaliacaoId || 'nova'}
            obraIdInicial={rota.params.obraId}
            obraInicial={rota.params.obraInicial}
            avaliacaoId={rota.params.avaliacaoId}
            onPublicado={(avaliacao) => {
              atualizarFeed();
              navegar('inicio');
              setTimeout(() => abrirCard(avaliacao), 0);
            }}
            onCancelar={(original) => {
              navegar('inicio');
              if (original) setTimeout(() => abrirCard(original), 0);
            }}
            onEditarExistente={(avaliacao) => navegar('criar', { avaliacaoId: avaliacao.id })}
          />
        );
      case 'inicio':
      default:
        return (
          <HomePage onAbrirCard={abrirCard} onIrParaAutor={irParaPerfil} navegar={navegar} versaoFeed={versaoFeed} />
        );
    }
  };

  if (PAGINAS_DE_CONTA.includes(pagina)) {
    return (
      <>
        {renderPagina()}
        <LoginModal onCriarConta={() => navegar('cadastro')} onEsqueciSenha={() => navegar('recuperar-senha')} />
      </>
    );
  }

  const semBarra = pagina === 'criar';

  return (
    <div className="rr-app">
      <Header rotaAtual={pagina} navegar={navegar} onBuscar={(termo) => navegar('busca', { termo })} />
      <AvisoConexao />

      <main className={`app-main ${semBarra ? 'app-main--sem-barra' : ''}`}>
        {/* key: a página nova entra com animação ao trocar de tela */}
        <div key={pagina} className="app-pagina">
          {renderPagina()}
        </div>
      </main>

      {!semBarra && <BottomNav rotaAtual={pagina} navegar={navegar} />}

      {cardNaTela.valor && (
        <CardModal
          avaliacao={cardNaTela.valor.avaliacao}
          saindo={cardNaTela.saindo}
          focarComentarios={cardNaTela.valor.focarComentarios}
          anterior={anterior}
          proxima={proxima}
          onNavegarCard={(av, opcoes) => abrirCard(av, opcoes)}
          onFechar={fecharCard}
          onIrParaAutor={irParaPerfil}
          onIrParaArtista={(artistaId) => navegar('artista', { artistaId })}
          onIrParaObra={(obraId) => navegar('obra', { obraId })}
          onAvaliarTambem={(av) =>
            navegar('criar', {
              obraId: av.obraId,
              obraInicial: {
                id: av.obraId,
                titulo: av.obraTitulo,
                tipo: av.obraTipo,
                genero: av.obraGenero,
                capaUrl: av.obraCapaUrl,
                cor: av.obraCor,
                ano: av.obraAno,
                artistaId: av.artistaId,
                artistaNome: av.artistaNome,
              },
            })
          }
          onEditar={(av) => navegar('criar', { avaliacaoId: av.id })}
          onExcluida={() => {
            fecharCard();
            atualizarFeed();
          }}
        />
      )}

      <LoginModal onCriarConta={() => navegar('cadastro')} onEsqueciSenha={() => navegar('recuperar-senha')} />
    </div>
  );
}

export default function App() {
  return (
    <TemaProvider>
      <AuthProvider>
        <SocialProvider>
          <NotificacoesProvider>
            <UiProvider>
              <RiffReviewApp />
            </UiProvider>
          </NotificacoesProvider>
        </SocialProvider>
      </AuthProvider>
    </TemaProvider>
  );
}
