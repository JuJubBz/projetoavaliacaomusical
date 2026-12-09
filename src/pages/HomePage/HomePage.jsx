import { useEffect, useState } from 'react';
import { MasonryGrid } from '../../components/MasonryGrid/MasonryGrid';
import { ReviewCard } from '../../components/ReviewCard/ReviewCard';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import './HomePage.css';

const LIMITE_VISITANTE = 20;

/**
 * Tela "Início" (PDF págs. 2-3):
 * - Visitante: faixa de apresentação no topo com botão "Criar conta" e rolagem limitada (~20 cards)
 *   seguida do bloco "Entre para ver mais".
 * - Logado: faixa sai, entra atalho para avaliar no topo e recomendações baseadas em curtidas.
 */
export function HomePage({ onAbrirCard, onCurtirCard, navegar, versaoFeed }) {
  const { estaLogado, abrirLogin, exigirLogin } = useAuth();
  const [avaliacoes, setAvaliacoes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    setErro('');

    api
      .listarAvaliacoes({ ordem: 'recentes' })
      .then((dados) => {
        if (ativo) setAvaliacoes(dados);
      })
      .catch((err) => {
        if (ativo) setErro(err.message || 'Erro ao carregar o feed.');
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [versaoFeed]);

  const cardsVisiveis = estaLogado ? avaliacoes : avaliacoes.slice(0, LIMITE_VISITANTE);

  return (
    <section className="rr-home">
      {!estaLogado ? (
        <div className="rr-hero-banner">
          <div>
            <h1>Descubra e avalie músicas em cards visuais</h1>
            <p>
              Explore opiniões reais sobre álbuns, faixas e artistas no estilo Pinterest.
              Ouça trechos e compartilhe sua nota de 1 a 5 estrelas.
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => abrirLogin()}>
            Criar conta
          </button>
        </div>
      ) : (
        <div className="rr-logged-banner">
          <div>
            <h2>Para você no RiffReview</h2>
            <p>Recomendações e avaliações recentes da comunidade.</p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => exigirLogin(() => navegar('criar'))}
          >
            + Nova avaliação
          </button>
        </div>
      )}

      {carregando && <p className="rr-status-msg">Carregando avaliações...</p>}
      {erro && <p className="rr-status-error">{erro}</p>}

      {!carregando && !erro && (
        <>
          <MasonryGrid>
            {cardsVisiveis.map((av) => (
              <ReviewCard
                key={av.id}
                avaliacao={av}
                onAbrir={onAbrirCard}
                onCurtir={onCurtirCard}
              />
            ))}
          </MasonryGrid>

          {!estaLogado && avaliacoes.length >= LIMITE_VISITANTE && (
            <div className="rr-guest-gate">
              <h3>Entre para ver mais avaliações</h3>
              <p>
                Visitantes podem navegar pelos primeiros {LIMITE_VISITANTE} cards. Faça login
                gratuitamente para continuar explorando sem limites.
              </p>
              <button type="button" className="btn btn-primary" onClick={() => abrirLogin()}>
                Entrar ou criar conta
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
