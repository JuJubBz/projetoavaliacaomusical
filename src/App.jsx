import { useCallback, useEffect, useState } from 'react';
import { BottomNav } from './components/BottomNav/BottomNav';
import { CardModal } from './components/CardModal/CardModal';
import { Header } from './components/Header/Header';
import { LoginModal } from './components/LoginModal/LoginModal';
import { AuthProvider } from './context/AuthContext';
import { ArtistPage } from './pages/ArtistPage/ArtistPage';
import { CreateReviewPage } from './pages/CreateReviewPage/CreateReviewPage';
import { ExplorePage } from './pages/ExplorePage/ExplorePage';
import { HomePage } from './pages/HomePage/HomePage';
import { ProfilePage } from './pages/ProfilePage/ProfilePage';
import { SearchPage } from './pages/SearchPage/SearchPage';
import { WorkPage } from './pages/WorkPage/WorkPage';
import { api } from './services/api';

function lerEstadoDaUrl() {
  const sp = new URLSearchParams(window.location.search);
  const pagina = sp.get('pagina') || 'inicio';
  const params = {};

  if (sp.get('userId')) params.userId = Number(sp.get('userId'));
  if (sp.get('artistaId')) params.artistaId = Number(sp.get('artistaId'));
  if (sp.get('obraId')) params.obraId = Number(sp.get('obraId'));
  if (sp.get('termo')) params.termo = sp.get('termo');

  const cardId = sp.get('card') ? Number(sp.get('card')) : null;
  return { rota: { pagina, params }, cardId };
}

function sincronizarUrl(rota, cardId = null, replace = false) {
  const url = new URL(window.location.href);
  url.search = '';

  if (rota.pagina && rota.pagina !== 'inicio') {
    url.searchParams.set('pagina', rota.pagina);
  }
  if (rota.params?.userId) url.searchParams.set('userId', String(rota.params.userId));
  if (rota.params?.artistaId) url.searchParams.set('artistaId', String(rota.params.artistaId));
  if (rota.params?.obraId) url.searchParams.set('obraId', String(rota.params.obraId));
  if (rota.params?.termo) url.searchParams.set('termo', rota.params.termo);
  if (cardId) url.searchParams.set('card', String(cardId));

  const destino = `${url.pathname}${url.search}`;
  if (replace) {
    window.history.replaceState({}, '', destino);
  } else {
    window.history.pushState({}, '', destino);
  }
}

/**
 * Componente raiz do RiffReview.
 * Centraliza a navegação sincronizada com a URL (RF31), a nova página de Obra (RF30)
 * e os popups globais (Card aberto com edição/exclusão RF17-RF18 e Login).
 */
function RiffReviewApp() {
  const [rota, setRota] = useState(() => lerEstadoDaUrl().rota);
  const [cardAberto, setCardAberto] = useState(null);
  const [modoEdicaoModal, setModoEdicaoModal] = useState(false);
  const [versaoFeed, setVersaoFeed] = useState(0);

  // Carrega card compartilhado via link (?card=ID) na abertura da página
  useEffect(() => {
    const { cardId } = lerEstadoDaUrl();
    if (!cardId) return;

    api
      .buscarAvaliacaoPorId(cardId)
      .then((av) => {
        setCardAberto(av);
        setModoEdicaoModal(false);
      })
      .catch(() => {
        sincronizarUrl(lerEstadoDaUrl().rota, null, true);
      });
  }, []);

  // Suporta botões Voltar/Avançar do navegador
  useEffect(() => {
    const handlePopState = () => {
      const { rota: novaRota, cardId } = lerEstadoDaUrl();
      setRota(novaRota);
      if (cardId) {
        api
          .buscarAvaliacaoPorId(cardId)
          .then((av) => {
            setCardAberto(av);
            setModoEdicaoModal(false);
          })
          .catch(() => setCardAberto(null));
      } else {
        setCardAberto(null);
        setModoEdicaoModal(false);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navegar = useCallback((pagina, params = {}) => {
    const novaRota = { pagina, params };
    setRota(novaRota);
    setCardAberto(null);
    setModoEdicaoModal(false);
    sincronizarUrl(novaRota, null, false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const abrirCard = useCallback(
    (avaliacao, editarDireto = false) => {
      setCardAberto(avaliacao);
      setModoEdicaoModal(editarDireto);
      if (avaliacao?.id) {
        sincronizarUrl(rota, avaliacao.id, false);
      }
    },
    [rota],
  );

  const fecharCard = useCallback(() => {
    setCardAberto(null);
    setModoEdicaoModal(false);
    sincronizarUrl(rota, null, false);
  }, [rota]);

  const handleBuscar = (termo) => {
    navegar('busca', { termo });
  };

  const handleCurtirCard = async (avaliacaoId) => {
    try {
      const atualizada = await api.curtirAvaliacao(avaliacaoId);
      setVersaoFeed((v) => v + 1);
      if (cardAberto && cardAberto.id === avaliacaoId) {
        setCardAberto(atualizada);
      }
    } catch {
      // Erros de API podem ser exibidos via toast no futuro
    }
  };

  const handleAvaliacaoAtualizada = (atualizada) => {
    setCardAberto(atualizada);
    setModoEdicaoModal(false);
    setVersaoFeed((v) => v + 1);
  };

  const handleAvaliacaoExcluida = () => {
    fecharCard();
    setVersaoFeed((v) => v + 1);
  };

  const renderPagina = () => {
    switch (rota.pagina) {
      case 'explorar':
        return (
          <ExplorePage
            onAbrirCard={(av) => abrirCard(av, false)}
            onCurtirCard={handleCurtirCard}
            versaoFeed={versaoFeed}
          />
        );
      case 'busca':
        return (
          <SearchPage
            termoBusca={rota.params.termo}
            onIrParaPerfil={(userId) => navegar('perfil', { userId })}
            onIrParaArtista={(artistaId) => navegar('artista', { artistaId })}
            onIrParaObra={(obraId) => navegar('obra', { obraId })}
            onAvaliarObra={(obraId, obraInicial) => navegar('criar', { obraId, obraInicial })}
          />
        );
      case 'perfil':
        return (
          <ProfilePage
            userId={rota.params.userId}
            onAbrirCard={(av) => abrirCard(av, false)}
            onEditarCard={(av) => abrirCard(av, true)}
            onCurtirCard={handleCurtirCard}
            onFeedAlterado={() => setVersaoFeed((v) => v + 1)}
            versaoFeed={versaoFeed}
          />
        );
      case 'artista':
        return (
          <ArtistPage
            artistaId={rota.params.artistaId}
            onAbrirCard={(av) => abrirCard(av, false)}
            onCurtirCard={handleCurtirCard}
            onIrParaObra={(obraId) => navegar('obra', { obraId })}
            onAvaliarObra={(obraId) => navegar('criar', { obraId })}
            versaoFeed={versaoFeed}
          />
        );
      case 'obra':
        return (
          <WorkPage
            obraId={rota.params.obraId}
            onAbrirCard={(av) => abrirCard(av, false)}
            onCurtirCard={handleCurtirCard}
            onIrParaArtista={(artistaId) => navegar('artista', { artistaId })}
            onAvaliarObra={(obraId, obraInicial) => navegar('criar', { obraId, obraInicial })}
            versaoFeed={versaoFeed}
          />
        );
      case 'criar':
        return (
          <CreateReviewPage
            obraIdInicial={rota.params.obraId}
            obraInicial={rota.params.obraInicial}
            onPublicado={(userId) => {
              setVersaoFeed((v) => v + 1);
              navegar('perfil', { userId });
            }}
            onCancelar={() => navegar('inicio')}
          />
        );
      case 'inicio':
      default:
        return (
          <HomePage
            onAbrirCard={(av) => abrirCard(av, false)}
            onCurtirCard={handleCurtirCard}
            navegar={navegar}
            versaoFeed={versaoFeed}
          />
        );
    }
  };

  return (
    <div className="rr-app">
      <Header rotaAtual={rota.pagina} navegar={navegar} onBuscar={handleBuscar} />

      <main className="app-main">{renderPagina()}</main>

      <BottomNav rotaAtual={rota.pagina} navegar={navegar} />

      {/* Popup / Tela inteira de Card aberto */}
      <CardModal
        avaliacao={cardAberto}
        modoEdicaoInicial={modoEdicaoModal}
        onFechar={fecharCard}
        onCurtir={handleCurtirCard}
        onAvaliacaoAtualizada={handleAvaliacaoAtualizada}
        onAvaliacaoExcluida={handleAvaliacaoExcluida}
        onIrParaAutor={(userId) => navegar('perfil', { userId })}
        onIrParaArtista={(artistaId) => navegar('artista', { artistaId })}
        onIrParaObra={(obraId) => navegar('obra', { obraId })}
        onAvaliarTambem={(obraId) => navegar('criar', { obraId })}
        onSelecionarOutroCard={(outroCard) => abrirCard(outroCard, false)}
      />

      {/* Popup de Login (só aparece quando visitante tenta gravar algo) */}
      <LoginModal />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <RiffReviewApp />
    </AuthProvider>
  );
}
