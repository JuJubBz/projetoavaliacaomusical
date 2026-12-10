import { useState } from 'react';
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
import { api } from './services/api';

/**
 * Componente raiz do RiffReview.
 * Centraliza a navegação entre as telas (Início, Explorar, Busca, Perfil pessoal,
 * Perfil do artista, Criar avaliação) e os dois popups globais (Card aberto e Login).
 */
function RiffReviewApp() {
  const [rota, setRota] = useState({ pagina: 'inicio', params: {} });
  const [cardAberto, setCardAberto] = useState(null);
  const [versaoFeed, setVersaoFeed] = useState(0);

  const navegar = (pagina, params = {}) => {
    setRota({ pagina, params });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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

  const renderPagina = () => {
    switch (rota.pagina) {
      case 'explorar':
        return (
          <ExplorePage
            onAbrirCard={setCardAberto}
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
            onAvaliarObra={(obraId, obraInicial) => navegar('criar', { obraId, obraInicial })}
          />
        );
      case 'perfil':
        return (
          <ProfilePage
            userId={rota.params.userId}
            onAbrirCard={setCardAberto}
            onCurtirCard={handleCurtirCard}
            versaoFeed={versaoFeed}
          />
        );
      case 'artista':
        return (
          <ArtistPage
            artistaId={rota.params.artistaId}
            onAbrirCard={setCardAberto}
            onCurtirCard={handleCurtirCard}
            onAvaliarObra={(obraId) => navegar('criar', { obraId })}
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
            onAbrirCard={setCardAberto}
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
        onFechar={() => setCardAberto(null)}
        onCurtir={handleCurtirCard}
        onIrParaAutor={(userId) => navegar('perfil', { userId })}
        onIrParaArtista={(artistaId) => navegar('artista', { artistaId })}
        onAvaliarTambem={(obraId) => navegar('criar', { obraId })}
        onSelecionarOutroCard={(outroCard) => setCardAberto(outroCard)}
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
