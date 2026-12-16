import { useEffect, useRef, useState } from 'react';
import { MasonryGrid } from '../../components/MasonryGrid/MasonryGrid';
import { ReviewCard } from '../../components/ReviewCard/ReviewCard';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import './WorkPage.css';

function formatarDuracao(segundos) {
  if (!segundos || segundos <= 0) return '';
  const min = Math.floor(segundos / 60);
  const seg = segundos % 60;
  return `${min}:${String(seg).padStart(2, '0')}`;
}

/**
 * Tela "Visualizar álbum ou música" (RF30):
 * - Exibe capa, artista, gênero, ano, nota média e distribuição das notas (1 a 5 estrelas).
 * - Quando for álbum, exibe a lista de faixas com preview de 30s por faixa via Deezer.
 * - Lista as avaliações recebidas com opções de ordenação (recentes | mais_votadas).
 */
export function WorkPage({
  obraId,
  onAbrirCard,
  onCurtirCard,
  onIrParaArtista,
  onAvaliarObra,
  versaoFeed,
}) {
  const { exigirLogin } = useAuth();
  const [detalhe, setDetalhe] = useState(null);
  const [ordem, setOrdem] = useState('recentes');
  const [erro, setErro] = useState('');
  const [copiado, setCopiado] = useState(false);
  const [tocandoUrl, setTocandoUrl] = useState('');
  const [carregandoMais, setCarregandoMais] = useState(false);
  const [erroAvaliacoes, setErroAvaliacoes] = useState('');
  const audioRef = useRef(null);
  const geracaoDetalhe = useRef(0);

  useEffect(() => {
    if (!obraId) return;
    const minhaGeracao = geracaoDetalhe.current + 1;
    geracaoDetalhe.current = minhaGeracao;
    let ativo = true;
    setDetalhe(null);
    setErro('');
    setErroAvaliacoes('');
    setCarregandoMais(false);

    api
      .buscarObraDetalhe(obraId, ordem, 0, 20)
      .then((dados) => {
        if (ativo) setDetalhe(dados);
      })
      .catch((err) => {
        if (ativo) setErro(err.message || 'Erro ao carregar obra.');
      });

    return () => {
      ativo = false;
      if (audioRef.current) {
        audioRef.current.pause();
        setTocandoUrl('');
      }
    };
  }, [obraId, ordem, versaoFeed]);

  const togglePreviewFaixa = (url) => {
    if (!url) return;
    if (tocandoUrl === url && audioRef.current) {
      audioRef.current.pause();
      setTocandoUrl('');
      return;
    }
    if (audioRef.current) {
      audioRef.current.pause();
    }
    const audio = new Audio(url);
    audio.onended = () => setTocandoUrl('');
    audio.play().catch(() => setTocandoUrl(''));
    audioRef.current = audio;
    setTocandoUrl(url);
  };

  const handleCompartilhar = async () => {
    if (!detalhe?.obra) return;
    const url = new URL(window.location.origin + window.location.pathname);
    url.searchParams.set('pagina', 'obra');
    url.searchParams.set('obraId', String(detalhe.obra.id));
    const link = url.toString();

    try {
      await navigator.clipboard.writeText(link);
    } catch {
      const inputTemp = document.createElement('input');
      inputTemp.value = link;
      document.body.appendChild(inputTemp);
      inputTemp.select();
      document.execCommand('copy');
      document.body.removeChild(inputTemp);
    }

    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  };

  const carregarMaisAvaliacoes = async () => {
    if (!detalhe?.temProximaAvaliacao || carregandoMais) return;
    const minhaGeracao = geracaoDetalhe.current;
    setCarregandoMais(true);
    setErroAvaliacoes('');
    const proxima = detalhe.paginaAvaliacoes + 1;
    try {
      const resultado = await api.listarAvaliacoesPorObraPagina(obraId, proxima, 20, ordem);
      if (minhaGeracao !== geracaoDetalhe.current) return;
      setDetalhe((atual) => atual && ({
        ...atual,
        avaliacoes: [...atual.avaliacoes, ...resultado.itens],
        paginaAvaliacoes: proxima,
        temProximaAvaliacao: resultado.temProxima,
      }));
    } catch (err) {
      if (minhaGeracao === geracaoDetalhe.current) setErroAvaliacoes(err.message || 'Não foi possível carregar mais avaliações.');
    } finally {
      if (minhaGeracao === geracaoDetalhe.current) setCarregandoMais(false);
    }
  };

  if (erro && !detalhe) return <p className="rr-status-error">{erro}</p>;
  if (!detalhe) return <p>Carregando detalhes da obra...</p>;

  const { obra, distribuicaoNotas, faixas, avaliacoes } = detalhe;
  const totalAvaliacoes = obra.totalAvaliacoes || 0;

  return (
    <section className="rr-work-page">
      {/* Cabeçalho da obra */}
      <div className="rr-work-hero">
        <img
          src={obra.capaUrl || 'https://picsum.photos/seed/music-placeholder/400/400'}
          alt={`Capa de ${obra.titulo}`}
          className="rr-work-hero-cover"
        />

        <div className="rr-work-hero-body">
          <div className="rr-work-hero-meta">
            <span className="rr-pill">{obra.tipo}</span>
            <span className="rr-pill">{obra.genero}</span>
            {obra.anoLancamento && <span className="rr-muted">{obra.anoLancamento}</span>}
          </div>

          <h1>{obra.titulo}</h1>

          <button
            type="button"
            className="rr-link-btn"
            onClick={() => onIrParaArtista(obra.artistaId)}
          >
            Artista: <strong>{obra.artistaNome}</strong>
          </button>

          {obra.trechoAudioUrl && (
            <audio controls src={obra.trechoAudioUrl} className="rr-work-audio">
              Seu navegador não suporta áudio.
            </audio>
          )}

          <div className="rr-work-hero-actions">
            <button
              type="button"
              className="btn btn-primary rr-btn-sm"
              onClick={() => exigirLogin(() => onAvaliarObra(obra.id, obra))}
            >
              + Avaliar {obra.tipo === 'ALBUM' ? 'álbum' : 'obra'}
            </button>
            <button
              type="button"
              className="btn btn-outline rr-btn-sm"
              onClick={handleCompartilhar}
            >
              {copiado ? '✓ Link copiado!' : '🔗 Compartilhar'}
            </button>
          </div>
        </div>
      </div>

      {/* Distribuição das notas + Lista de faixas (quando álbum) */}
      <div className="rr-work-stats-grid">
        <div className="rr-rating-box">
          <h2>Nota média e distribuição</h2>
          <div className="rr-rating-summary">
            <div className="rr-rating-big">
              <div className="rr-rating-number">{obra.notaMedia}</div>
              <div className="stars">★★★★★</div>
              <span className="rr-muted">{totalAvaliacoes} avaliações</span>
            </div>

            <div className="rr-rating-bars">
              {[5, 4, 3, 2, 1].map((estrela) => {
                const qtd = Number(distribuicaoNotas?.[estrela] || 0);
                const pct = totalAvaliacoes > 0 ? Math.round((qtd / totalAvaliacoes) * 100) : 0;
                return (
                  <div key={estrela} className="rr-bar-row">
                    <span className="rr-bar-label">{estrela} ★</span>
                    <div className="rr-bar-track">
                      <div className="rr-bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="rr-bar-count">{qtd}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {obra.tipo === 'ALBUM' && (
          <div className="rr-tracklist-box">
            <h2>Faixas do álbum ({faixas.length})</h2>
            {faixas.length === 0 ? (
              <p className="rr-muted">Lista de faixas indisponível para este álbum.</p>
            ) : (
              <ul className="rr-tracklist">
                {faixas.map((faixa) => (
                  <li key={`${faixa.numero}-${faixa.titulo}`} className="rr-track-row">
                    <span className="rr-track-num">{faixa.numero}.</span>
                    <span className="rr-track-title">{faixa.titulo}</span>
                    {faixa.duracaoSegundos > 0 && (
                      <span className="rr-track-duration">
                        {formatarDuracao(faixa.duracaoSegundos)}
                      </span>
                    )}
                    {faixa.trechoAudioUrl && (
                      <button
                        type="button"
                        className={`rr-play-mini-btn ${tocandoUrl === faixa.trechoAudioUrl ? 'playing' : ''}`}
                        onClick={() => togglePreviewFaixa(faixa.trechoAudioUrl)}
                        title="Ouvir prévia de 30s"
                        aria-label={`Ouvir prévia de ${faixa.titulo}`}
                      >
                        {tocandoUrl === faixa.trechoAudioUrl ? '⏸' : '▶'}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Avaliações recebidas com ordenação (RF30) */}
      <div className="rr-work-reviews-header">
        <h2>Avaliações recebidas ({totalAvaliacoes})</h2>
        <select
          value={ordem}
          onChange={(e) => setOrdem(e.target.value)}
          aria-label="Ordenar avaliações da obra"
        >
          <option value="recentes">Mais recentes</option>
          <option value="mais_votadas">Mais votadas</option>
        </select>
      </div>

      {avaliacoes.length === 0 ? (
        <div className="empty-state">Nenhuma avaliação publicada para esta obra ainda.</div>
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
    </section>
  );
}
