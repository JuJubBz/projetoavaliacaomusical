import { useEffect, useState } from 'react';
import { MasonryGrid } from '../../components/MasonryGrid/MasonryGrid';
import { ReviewCard } from '../../components/ReviewCard/ReviewCard';
import { api } from '../../services/api';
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

  useEffect(() => {
    let ativo = true;
    setCarregando(true);

    api
      .listarAvaliacoes({
        tipo: tipo || undefined,
        genero: genero || undefined,
        notaMin: notaMin || undefined,
        ordem,
      })
      .then((lista) => {
        if (ativo) setAvaliacoes(lista.map(dados.normalizarAvaliacao));
      })
      .catch(async (erro) => {
        if (!ativo) return;
        // Servidor desligado: filtra os dados de exemplo aqui mesmo
        if (!dados.ehErroDeConexao(erro)) {
          setAvaliacoes([]);
          return;
        }
        const lista = (await dados.listarAvaliacoes())
          .filter((a) => !tipo || a.obraTipo === tipo)
          .filter((a) => !genero || (a.obraGenero || '').toLowerCase().includes(genero.toLowerCase()))
          .filter((a) => !notaMin || a.nota >= Number(notaMin));
        if (ativo) setAvaliacoes(lista);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [tipo, genero, notaMin, ordem, versaoFeed]);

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
    </section>
  );
}
