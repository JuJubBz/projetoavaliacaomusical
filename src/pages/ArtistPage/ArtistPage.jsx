import { useEffect, useRef, useState } from 'react';
import { BotaoSeguirArtista } from '../../components/BotaoSeguir/BotaoSeguir';
import { MasonryGrid } from '../../components/MasonryGrid/MasonryGrid';
import { ReviewCard } from '../../components/ReviewCard/ReviewCard';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import './ArtistPage.css';

/**
 * Tela "Perfil do artista":
 * Organizado em abas: Visão geral, Álbuns e Músicas.
 * Clicar em um álbum ou música abre a página completa da obra (RF30).
 */
export function ArtistPage({
  artistaId,
  onAbrirCard,
  onCurtirCard,
  onIrParaObra,
  onAvaliarObra,
  versaoFeed,
}) {
  const { exigirLogin } = useAuth();
  const [detalhe, setDetalhe] = useState(null);
  const [aba, setAba] = useState('geral');
  const [erro, setErro] = useState('');
  const [erroAvaliacoes, setErroAvaliacoes] = useState('');
  const [carregandoMais, setCarregandoMais] = useState(false);
  const geracaoDetalhe = useRef(0);

  useEffect(() => {
    if (!artistaId) return;
    const minhaGeracao = geracaoDetalhe.current + 1;
    geracaoDetalhe.current = minhaGeracao;
    let ativo = true;
    setDetalhe(null);
    setErro('');
    setErroAvaliacoes('');
    setCarregandoMais(false);

    api
      .buscarArtistaDetalhe(artistaId, 0, 20)
      .then((dados) => {
        if (ativo) setDetalhe(dados);
      })
      .catch((err) => {
        if (ativo) setErro(err.message || 'Erro ao carregar artista.');
      });

    return () => {
      ativo = false;
    };
  }, [artistaId, versaoFeed]);

  const carregarMaisAvaliacoes = async () => {
    if (!detalhe?.temProximaAvaliacao || carregandoMais) return;
    const minhaGeracao = geracaoDetalhe.current;
    setCarregandoMais(true);
    setErroAvaliacoes('');
    const proxima = detalhe.paginaAvaliacoes + 1;
    try {
      const novosDados = await api.buscarArtistaDetalhe(artistaId, proxima, 20);
      if (minhaGeracao !== geracaoDetalhe.current) return;
      setDetalhe((atual) => atual && ({
        ...atual,
        avaliacoes: [...atual.avaliacoes, ...novosDados.avaliacoes],
        paginaAvaliacoes: novosDados.paginaAvaliacoes,
        totalPaginasAvaliacoes: novosDados.totalPaginasAvaliacoes,
        temProximaAvaliacao: novosDados.temProximaAvaliacao,
      }));
    } catch (err) {
      if (minhaGeracao === geracaoDetalhe.current) setErroAvaliacoes(err.message || 'Não foi possível carregar mais avaliações.');
    } finally {
      if (minhaGeracao === geracaoDetalhe.current) setCarregandoMais(false);
    }
  };

  if (erro && !detalhe) return <p className="rr-status-error">{erro}</p>;
  if (!detalhe) return <p>Carregando perfil do artista...</p>;

  const { artista, albuns, musicas, avaliacoes } = detalhe;

  const renderObras = (lista, vazioMsg) => {
    if (lista.length === 0) return <div className="empty-state">{vazioMsg}</div>;
    return (
      <div className="rr-artist-works">
        {lista.map((obra) => (
          <div key={obra.id} className="rr-work-card">
            <img
              src={obra.capaUrl}
              alt={obra.titulo}
              className="rr-work-cover"
              style={{ cursor: 'pointer' }}
              onClick={() => onIrParaObra && onIrParaObra(obra.id)}
            />
            <div className="rr-work-info">
              <button
                type="button"
                className="rr-link-btn"
                onClick={() => onIrParaObra && onIrParaObra(obra.id)}
              >
                <strong>{obra.titulo}</strong>
              </button>
              <span className="rr-muted">
                {obra.anoLancamento || '—'} • {obra.genero}
              </span>
              <span className="stars">
                ★ {obra.notaMedia} ({obra.totalAvaliacoes} avaliações)
              </span>
            </div>
            <button
              type="button"
              className="btn btn-primary rr-btn-sm"
              onClick={() => exigirLogin(() => onAvaliarObra(obra.id))}
            >
              Avaliar
            </button>
          </div>
        ))}
      </div>
    );
  };

  return (
    <section className="rr-artist-page">
      <div className="rr-artist-banner">
        <img src={artista.fotoUrl} alt={artista.nome} className="rr-artist-photo" />
        <div>
          <span className="rr-pill">{artista.genero}</span>
          <h1>{artista.nome}</h1>
          <p className="rr-artist-bio">{artista.biografia}</p>
          <p className="stars">
            ★ Média geral: {artista.notaMedia} ({artista.totalAvaliacoes} avaliações)
          </p>
          <BotaoSeguirArtista artistaId={artista.id} nome={artista.nome} />
        </div>
      </div>

      {/* Abas: Visão geral, Álbuns, Músicas */}
      <div className="rr-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={aba === 'geral'}
          className={`rr-tab ${aba === 'geral' ? 'active' : ''}`}
          onClick={() => setAba('geral')}
        >
          Visão geral
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={aba === 'albuns'}
          className={`rr-tab ${aba === 'albuns' ? 'active' : ''}`}
          onClick={() => setAba('albuns')}
        >
          Álbuns ({albuns.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={aba === 'musicas'}
          className={`rr-tab ${aba === 'musicas' ? 'active' : ''}`}
          onClick={() => setAba('musicas')}
        >
          Músicas ({musicas.length})
        </button>
      </div>

      {aba === 'geral' && (
        <div>
          <h2 className="rr-section-heading">Avaliações sobre {artista.nome}</h2>
          {avaliacoes.length === 0 ? (
            <div className="empty-state">Nenhuma avaliação publicada para este artista ainda.</div>
          ) : (
            <MasonryGrid>
              {avaliacoes.map((av) => (
                <ReviewCard
                  key={av.id}
                  avaliacao={av}
                  onAbrir={onAbrirCard}
                  onCurtir={onCurtirCard}
                />
              ))}
            </MasonryGrid>
          )}
          {erroAvaliacoes && <p className="rr-status-error" role="status">{erroAvaliacoes}</p>}
          {detalhe.temProximaAvaliacao && (
            <div className="rr-explore-more">
              <button type="button" className="btn btn-outline" onClick={carregarMaisAvaliacoes} disabled={carregandoMais}>
                {carregandoMais ? 'Carregando...' : 'Carregar mais avaliações'}
              </button>
            </div>
          )}
        </div>
      )}

      {aba === 'albuns' && renderObras(albuns, 'Nenhum álbum cadastrado para este artista.')}
      {aba === 'musicas' && renderObras(musicas, 'Nenhuma música cadastrada para este artista.')}
    </section>
  );
}
