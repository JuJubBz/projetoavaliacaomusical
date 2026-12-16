import { useEffect, useRef, useState } from 'react';
import { MasonryGrid } from '../../components/MasonryGrid/MasonryGrid';
import { ReviewCard } from '../../components/ReviewCard/ReviewCard';
import * as dados from '../../services/dados';
import './ExplorePage.css';

/**
 * Tela "Explorar" (PDF pág. 3):
 * Grade de cards com filtros por: tipo (artista, álbum, música), gênero, nota mínima e ordem.
 */
export function ExplorePage({ onAbrirCard, onCurtirCard, versaoFeed }) {
  const [tipo, setTipo] = useState('');
  const [genero, setGenero] = useState('');
  const [notaMin, setNotaMin] = useState('');
  const [ordem, setOrdem] = useState('recentes');
  const [avaliacoes, setAvaliacoes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [carregandoMais, setCarregandoMais] = useState(false);
  const [temProxima, setTemProxima] = useState(false);
  const [pagina, setPagina] = useState(0);
  const [erro, setErro] = useState('');
  const geracao = useRef(0);

  const filtrosAtivos = Boolean(tipo || genero.trim() || notaMin || ordem !== 'recentes');
  /** Volta tudo ao padrão: a lista recarrega com todas as avaliações, das mais recentes para as antigas. */
  const limparFiltros = () => {
    setTipo('');
    setGenero('');
    setNotaMin('');
    setOrdem('recentes');
  };

  useEffect(() => {
    const minhaGeracao = geracao.current + 1;
    geracao.current = minhaGeracao;
    let ativo = true;
    setCarregando(true);
    setCarregandoMais(false);
    setAvaliacoes([]);
    setPagina(0);
    setTemProxima(false);
    setErro('');
    const filtros = {
      tipo: tipo || undefined,
      genero: genero || undefined,
      notaMin: notaMin || undefined,
      ordem,
    };

    dados.listarAvaliacoesPagina(filtros, 0)
      .then((resultado) => {
        if (!ativo) return;
        setAvaliacoes(resultado.itens);
        setTemProxima(resultado.temProxima);
      })
      .catch((err) => {
        if (ativo) setErro(err.message || 'Não foi possível carregar as avaliações.');
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [tipo, genero, notaMin, ordem, versaoFeed]);

  const carregarMais = async () => {
    if (carregandoMais || !temProxima) return;
    const minhaGeracao = geracao.current;
    const proximaPagina = pagina + 1;
    setCarregandoMais(true);
    setErro('');
    try {
      const resultado = await dados.listarAvaliacoesPagina({
        tipo: tipo || undefined,
        genero: genero || undefined,
        notaMin: notaMin || undefined,
        ordem,
      }, proximaPagina);
      if (minhaGeracao !== geracao.current) return;
      setAvaliacoes((atuais) => [...atuais, ...resultado.itens]);
      setPagina(proximaPagina);
      setTemProxima(resultado.temProxima);
    } catch (err) {
      if (minhaGeracao === geracao.current) setErro(err.message || 'Não foi possível carregar mais avaliações.');
    } finally {
      if (minhaGeracao === geracao.current) setCarregandoMais(false);
    }
  };

  return (
    <section className="rr-explore">
      <h1 className="page-title">Explorar</h1>
      <p className="page-subtitle">
        Filtre avaliações por tipo de obra, gênero musical, nota e ordenação.
      </p>

      <div className="rr-filters-bar">
        <select value={tipo} onChange={(e) => setTipo(e.target.value)} aria-label="Filtrar por tipo">
          <option value="">Todos os tipos</option>
          <option value="MUSICA">Músicas</option>
          <option value="ALBUM">Álbuns</option>
          <option value="ARTISTA">Artistas</option>
        </select>

        <input
          type="text"
          placeholder="Gênero (ex.: MPB, Indie...)"
          value={genero}
          onChange={(e) => setGenero(e.target.value)}
          aria-label="Filtrar por gênero"
        />

        <select value={notaMin} onChange={(e) => setNotaMin(e.target.value)} aria-label="Filtrar por nota">
          <option value="">Qualquer nota</option>
          <option value="5">5 estrelas</option>
          <option value="4">4+ estrelas</option>
          <option value="3">3+ estrelas</option>
        </select>

        <select value={ordem} onChange={(e) => setOrdem(e.target.value)} aria-label="Ordenar por">
          <option value="recentes">Mais recentes</option>
          <option value="mais_votadas">Mais votadas</option>
        </select>
      </div>

      {filtrosAtivos && (
        <button type="button" className="rr-filters-limpar" onClick={limparFiltros}>
          Limpar filtros
        </button>
      )}

      {carregando ? (
        <p>Carregando resultados...</p>
      ) : avaliacoes.length === 0 ? (
        <div className="empty-state">Nenhuma avaliação encontrada com esses filtros.</div>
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
      {erro && <p className="rr-status-error" role="status">{erro}</p>}
      {!carregando && temProxima && (
        <div className="rr-explore-more">
          <button type="button" className="btn btn-outline" onClick={carregarMais} disabled={carregandoMais}>
            {carregandoMais ? 'Carregando...' : 'Carregar mais avaliações'}
          </button>
        </div>
      )}
    </section>
  );
}
