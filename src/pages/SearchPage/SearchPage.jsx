import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MasonryGrid } from '../../components/MasonryGrid/MasonryGrid';
import { ReviewCard } from '../../components/ReviewCard/ReviewCard';
import { useAuth } from '../../context/AuthContext';
import { useSocial } from '../../context/SocialContext';
import { api } from '../../services/api';
import * as dados from '../../services/dados';
import './SearchPage.css';

/** Na aba "Todas", a seção de avaliações mostra só os primeiros cards; o resto fica na aba própria. */
const CARDS_NA_ABA_TODAS = 8;

/**
 * Tela "Busca":
 * Encontra perfis pessoais, artistas, álbuns e músicas tanto no banco local
 * quanto diretamente no catálogo do Deezer, permitindo abrir a página da obra (RF30)
 * ou avaliar diretamente.
 * No topo ficam os cards de avaliações: primeiro os da obra ou do artista buscado,
 * depois os que só citam o termo no texto. A ordem vem do back-end (parâmetro q).
 */
export function SearchPage({
  termoBusca,
  onBuscar,
  onIrParaPerfil,
  onIrParaArtista,
  onIrParaObra,
  onAvaliarObra,
  onAbrirCard,
}) {
  const { exigirLogin, estaLogado } = useAuth();
  const { segue, meSegue, ehAmigo, segueArtista } = useSocial();
  const [campoBusca, setCampoBusca] = useState(termoBusca || '');
  const [aba, setAba] = useState('todas');
  const [filtroPessoa, setFiltroPessoa] = useState('todos'); // todos | amigos | seguindo | seguidores | nao_segue
  const [filtroGeneroArtista, setFiltroGeneroArtista] = useState('');
  const [apenasArtistasSeguidos, setApenasArtistasSeguidos] = useState(false);
  const [resultados, setResultados] = useState({ usuarios: [], artistas: [], obras: [] });
  const [deezerResultados, setDeezerResultados] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [importandoChave, setImportandoChave] = useState('');
  const [tocandoUrl, setTocandoUrl] = useState('');
  const audioRef = useRef(null);

  // Cards de avaliações da busca, com filtros de tipo e nota
  const [avTipo, setAvTipo] = useState('');
  const [avNotaMin, setAvNotaMin] = useState('');
  const [avaliacoes, setAvaliacoes] = useState({ itens: [], total: 0, temProxima: false });
  const [avCarregando, setAvCarregando] = useState(false);
  const [avCarregandoMais, setAvCarregandoMais] = useState(false);
  const cargaAv = useRef({ geracao: 0, pagina: 0, ocupado: false });

  const filtrosAv = useCallback(
    () => ({ q: termoBusca?.trim(), tipo: avTipo || undefined, notaMin: avNotaMin || undefined, ordem: 'recentes' }),
    [termoBusca, avTipo, avNotaMin],
  );

  useEffect(() => {
    const geracao = cargaAv.current.geracao + 1;
    cargaAv.current = { geracao, pagina: 0, ocupado: false };
    if (!termoBusca?.trim()) {
      setAvaliacoes({ itens: [], total: 0, temProxima: false });
      return;
    }
    setAvCarregando(true);
    dados
      .listarAvaliacoesPagina(filtrosAv(), 0)
      .then((r) => {
        if (cargaAv.current.geracao !== geracao) return;
        setAvaliacoes({ itens: r.itens || [], total: r.total ?? (r.itens || []).length, temProxima: Boolean(r.temProxima) });
      })
      .catch(() => cargaAv.current.geracao === geracao && setAvaliacoes({ itens: [], total: 0, temProxima: false }))
      .finally(() => cargaAv.current.geracao === geracao && setAvCarregando(false));
  }, [termoBusca, filtrosAv]);

  const carregarMaisAvaliacoes = async () => {
    const atual = cargaAv.current;
    if (atual.ocupado) return;
    atual.ocupado = true;
    const { geracao } = atual;
    setAvCarregandoMais(true);
    try {
      const r = await dados.listarAvaliacoesPagina(filtrosAv(), atual.pagina + 1);
      if (cargaAv.current.geracao !== geracao) return;
      cargaAv.current.pagina += 1;
      setAvaliacoes((anterior) => {
        const ids = new Set(anterior.itens.map((a) => a.id));
        return {
          itens: [...anterior.itens, ...(r.itens || []).filter((a) => !ids.has(a.id))],
          total: r.total ?? anterior.total,
          temProxima: Boolean(r.temProxima),
        };
      });
    } finally {
      if (cargaAv.current.geracao === geracao) {
        cargaAv.current.ocupado = false;
        setAvCarregandoMais(false);
      }
    }
  };

  useEffect(() => {
    setCampoBusca(termoBusca || '');
  }, [termoBusca]);

  useEffect(() => {
    if (!termoBusca?.trim()) {
      setResultados({ usuarios: [], artistas: [], obras: [] });
      setDeezerResultados([]);
      return;
    }

    let ativo = true;
    setCarregando(true);

    Promise.all([
      api.buscar(termoBusca).catch(() => ({ usuarios: [], artistas: [], obras: [] })),
      api.buscarDeezer(termoBusca).catch(() => []),
    ])
      .then(([locais, deezer]) => {
        if (!ativo) return;
        setResultados(locais);
        setDeezerResultados(deezer);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
      if (audioRef.current) {
        audioRef.current.pause();
        setTocandoUrl('');
      }
    };
  }, [termoBusca]);

  const togglePreview = (url) => {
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

  const handleAvaliarDeezer = (item) => {
    exigirLogin(async () => {
      const chave = `${item.tipo}-${item.deezerId}`;
      setImportandoChave(chave);
      try {
        const obraImportada = await api.importarObraDeezer(item);
        onAvaliarObra(obraImportada.id, obraImportada);
      } finally {
        setImportandoChave('');
      }
    });
  };

  const handleVerObraDeezer = async (item) => {
    const chave = `${item.tipo}-${item.deezerId}`;
    setImportandoChave(chave);
    try {
      const obraImportada = await api.importarObraDeezer(item);
      if (onIrParaObra) {
        onIrParaObra(obraImportada.id);
      }
    } finally {
      setImportandoChave('');
    }
  };

  const handleAbrirArtistaDeezer = async (item) => {
    const chave = `${item.tipo}-${item.deezerId}`;
    setImportandoChave(chave);
    try {
      const artistaImportado = await api.importarArtistaDeezer(item);
      onIrParaArtista(artistaImportado.id);
    } finally {
      setImportandoChave('');
    }
  };

  const handleSubmeterBusca = (e) => {
    e.preventDefault();
    if (campoBusca.trim() && onBuscar) {
      onBuscar(campoBusca.trim());
    }
  };

  const generosArtistas = useMemo(() => {
    const set = new Set((resultados.artistas || []).map((a) => a.genero).filter(Boolean));
    return [...set].sort();
  }, [resultados.artistas]);

  const artistasFiltrados = useMemo(() => {
    return (resultados.artistas || []).filter((art) => {
      if (filtroGeneroArtista && art.genero !== filtroGeneroArtista) return false;
      if (apenasArtistasSeguidos && estaLogado && !segueArtista(art.id)) return false;
      return true;
    });
  }, [resultados.artistas, filtroGeneroArtista, apenasArtistasSeguidos, estaLogado, segueArtista]);

  const pessoasFiltradas = useMemo(() => {
    return (resultados.usuarios || []).filter((user) => {
      if (!estaLogado || filtroPessoa === 'todos') return true;
      if (filtroPessoa === 'amigos') return ehAmigo(user.id);
      if (filtroPessoa === 'seguindo') return segue(user.id);
      if (filtroPessoa === 'seguidores') return meSegue(user.id);
      if (filtroPessoa === 'nao_segue') return !segue(user.id);
      return true;
    });
  }, [resultados.usuarios, estaLogado, filtroPessoa, ehAmigo, segue, meSegue]);

  const totalGeral =
    avaliacoes.total +
    deezerResultados.length +
    artistasFiltrados.length +
    resultados.obras.length +
    pessoasFiltradas.length;

  const ABAS = [
    { id: 'todas', rotulo: `Todas (${totalGeral})` },
    { id: 'avaliacoes', rotulo: `Avaliações (${avaliacoes.total})` },
    { id: 'deezer', rotulo: `Deezer (${deezerResultados.length})` },
    { id: 'artistas', rotulo: `Artistas (${artistasFiltrados.length})` },
    { id: 'obras', rotulo: `Obras (${resultados.obras.length})` },
    { id: 'pessoas', rotulo: `Pessoas (${pessoasFiltradas.length})` },
  ];

  const mostrar = (id) => aba === 'todas' || aba === id;

  return (
    <section className="rr-search-page">
      <form className="rr-search-inline" onSubmit={handleSubmeterBusca} role="search">
        <input
          type="search"
          className="rr-search-inline-input"
          placeholder="Buscar músicas, álbuns, artistas ou pessoas..."
          value={campoBusca}
          onChange={(e) => setCampoBusca(e.target.value)}
          aria-label="Buscar no RiffReview"
        />
        <button type="submit" className="btn btn-primary rr-btn-sm">
          Buscar
        </button>
      </form>

      <h1 className="page-title">
        {termoBusca?.trim() ? `Resultados para “${termoBusca}”` : 'Pesquisar no RiffReview'}
      </h1>

      {termoBusca?.trim() && (
        <div className="rr-search-tabs" role="tablist" aria-label="Categorias da busca">
          {ABAS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={aba === item.id}
              className={`rr-search-tab ${aba === item.id ? 'active' : ''}`}
              onClick={() => setAba(item.id)}
            >
              {item.rotulo}
            </button>
          ))}
        </div>
      )}

      {carregando && <p>Buscando no RiffReview e no Deezer...</p>}

      {!carregando && termoBusca?.trim() && (
        <div className="rr-search-groups">
          {/* Avaliações: primeiro as da obra ou do artista buscado */}
          {mostrar('avaliacoes') && (
            <div className="rr-search-group">
              <div className="rr-search-group-head">
                <h2>Avaliações ({avaliacoes.total})</h2>
                <div className="rr-search-subfilters">
                  <select
                    className="rr-filter-select"
                    value={avTipo}
                    onChange={(e) => setAvTipo(e.target.value)}
                    aria-label="Filtrar avaliações por tipo"
                  >
                    <option value="">Todos os tipos</option>
                    <option value="MUSICA">Músicas</option>
                    <option value="ALBUM">Álbuns</option>
                    <option value="ARTISTA">Artistas</option>
                  </select>
                  <select
                    className="rr-filter-select"
                    value={avNotaMin}
                    onChange={(e) => setAvNotaMin(e.target.value)}
                    aria-label="Filtrar avaliações por nota"
                  >
                    <option value="">Qualquer nota</option>
                    <option value="5">5 estrelas</option>
                    <option value="4">4+ estrelas</option>
                    <option value="3">3+ estrelas</option>
                  </select>
                  {(avTipo || avNotaMin) && (
                    <button
                      type="button"
                      className="rr-filter-chip"
                      onClick={() => {
                        setAvTipo('');
                        setAvNotaMin('');
                      }}
                    >
                      Limpar filtros
                    </button>
                  )}
                </div>
              </div>
              {avCarregando ? (
                <p className="rr-muted">Buscando avaliações...</p>
              ) : avaliacoes.itens.length === 0 ? (
                <p className="rr-muted">
                  {avTipo || avNotaMin
                    ? 'Nenhuma avaliação com esses filtros.'
                    : `Ninguém avaliou nada sobre “${termoBusca.trim()}” ainda.`}
                </p>
              ) : (
                <>
                  <MasonryGrid>
                    {(aba === 'todas' ? avaliacoes.itens.slice(0, CARDS_NA_ABA_TODAS) : avaliacoes.itens).map((av) => (
                      <ReviewCard key={av.id} avaliacao={av} onAbrir={onAbrirCard} />
                    ))}
                  </MasonryGrid>
                  {aba === 'todas' && avaliacoes.total > CARDS_NA_ABA_TODAS && (
                    <div className="rr-search-mais">
                      <button type="button" className="btn btn-outline" onClick={() => setAba('avaliacoes')}>
                        Ver todas as {avaliacoes.total} avaliações
                      </button>
                    </div>
                  )}
                  {aba === 'avaliacoes' && avaliacoes.temProxima && (
                    <div className="rr-search-mais">
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={carregarMaisAvaliacoes}
                        disabled={avCarregandoMais}
                      >
                        {avCarregandoMais ? 'Carregando...' : 'Carregar mais avaliações'}
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Catálogo Deezer */}
          {mostrar('deezer') && deezerResultados.length > 0 && (
            <div className="rr-search-group">
              <h2>Catálogo Deezer ({deezerResultados.length})</h2>
              <div className="rr-search-list">
                {deezerResultados.map((item) => {
                  const chave = `${item.tipo}-${item.deezerId}`;
                  const ocupada = importandoChave === chave;
                  return (
                    <div key={chave} className="rr-search-item rr-search-item-row">
                      <img
                        src={item.capaUrl || 'https://picsum.photos/seed/music-placeholder/100/100'}
                        alt={item.titulo}
                        className="rr-search-thumb"
                      />
                      <div className="rr-search-info">
                        <strong>{item.titulo}</strong>
                        <span className="rr-muted">
                          {item.artistaNome} • {item.tipo}
                        </span>
                      </div>
                      <div className="rr-search-actions">
                        {item.trechoAudioUrl && (
                          <button
                            type="button"
                            className={`rr-play-mini-btn ${tocandoUrl === item.trechoAudioUrl ? 'playing' : ''}`}
                            onClick={() => togglePreview(item.trechoAudioUrl)}
                            title="Ouvir prévia de 30s"
                            aria-label={`Ouvir prévia de ${item.titulo}`}
                          >
                            {tocandoUrl === item.trechoAudioUrl ? '⏸' : '▶'}
                          </button>
                        )}
                        {item.tipo === 'ARTISTA' ? (
                          <button
                            type="button"
                            className="btn btn-outline rr-btn-sm"
                            disabled={ocupada}
                            onClick={() => handleAbrirArtistaDeezer(item)}
                          >
                            Ver perfil
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-outline rr-btn-sm"
                            disabled={ocupada}
                            onClick={() => handleVerObraDeezer(item)}
                          >
                            Detalhes
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-primary rr-btn-sm"
                          disabled={ocupada}
                          onClick={() => handleAvaliarDeezer(item)}
                        >
                          {ocupada ? '...' : 'Avaliar'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Artistas locais (RF13: filtro por gênero e seguidos) */}
          {mostrar('artistas') && (
            <div className="rr-search-group">
            <div className="rr-search-group-head">
              <h2>Artistas no RiffReview ({artistasFiltrados.length})</h2>
              <div className="rr-search-subfilters">
                {generosArtistas.length > 0 && (
                  <select
                    className="rr-filter-select"
                    value={filtroGeneroArtista}
                    onChange={(e) => setFiltroGeneroArtista(e.target.value)}
                    aria-label="Filtrar artistas por gênero"
                  >
                    <option value="">Todos os gêneros</option>
                    {generosArtistas.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                )}
                {estaLogado && (
                  <button
                    type="button"
                    className={`rr-filter-chip ${apenasArtistasSeguidos ? 'active' : ''}`}
                    onClick={() => setApenasArtistasSeguidos((v) => !v)}
                  >
                    Artistas que sigo
                  </button>
                )}
              </div>
            </div>
            {artistasFiltrados.length === 0 ? (
              <p className="rr-muted">Nenhum artista local encontrado com esses filtros.</p>
            ) : (
              <div className="rr-search-list">
                {artistasFiltrados.map((art) => (
                  <button
                    key={art.id}
                    type="button"
                    className="rr-search-item"
                    onClick={() => onIrParaArtista(art.id)}
                  >
                    <img src={art.fotoUrl} alt={art.nome} className="rr-search-thumb" />
                    <div>
                      <strong>{art.nome}</strong>
                      <span className="rr-muted">{art.genero} • ★ {art.notaMedia}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
            </div>
          )}

          {/* Álbuns e Músicas locais */}
          {mostrar('obras') && (
            <div className="rr-search-group">
            <h2>Álbuns e Músicas no RiffReview ({resultados.obras.length})</h2>
            {resultados.obras.length === 0 ? (
              <p className="rr-muted">Nenhuma obra local encontrada.</p>
            ) : (
              <div className="rr-search-list">
                {resultados.obras.map((obra) => (
                  <div key={obra.id} className="rr-search-item rr-search-item-row">
                    <img
                      src={obra.capaUrl}
                      alt={obra.titulo}
                      className="rr-search-thumb"
                      style={{ cursor: 'pointer' }}
                      onClick={() => onIrParaObra && onIrParaObra(obra.id)}
                    />
                    <div className="rr-search-info">
                      <button
                        type="button"
                        className="rr-link-btn"
                        onClick={() => onIrParaObra && onIrParaObra(obra.id)}
                      >
                        <strong>{obra.titulo}</strong>
                      </button>
                      <span className="rr-muted">
                        {obra.artistaNome} • {obra.tipo} • ★ {obra.notaMedia}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline rr-btn-sm"
                      onClick={() => exigirLogin(() => onAvaliarObra(obra.id, obra))}
                    >
                      Avaliar
                    </button>
                  </div>
                ))}
              </div>
            )}
            </div>
          )}

          {/* Perfis pessoais (RF13: filtro por amigos, seguindo, seguidores, não sigo) */}
          {mostrar('pessoas') && (
            <div className="rr-search-group">
            <div className="rr-search-group-head">
              <h2>Perfis pessoais ({pessoasFiltradas.length})</h2>
              {estaLogado && (
                <div className="rr-search-subfilters" role="group" aria-label="Filtrar pessoas">
                  {[
                    ['todos', 'Todos'],
                    ['amigos', 'Amigos'],
                    ['seguindo', 'Seguindo'],
                    ['seguidores', 'Me seguem'],
                    ['nao_segue', 'Não sigo'],
                  ].map(([valor, rotulo]) => (
                    <button
                      key={valor}
                      type="button"
                      className={`rr-filter-chip ${filtroPessoa === valor ? 'active' : ''}`}
                      onClick={() => setFiltroPessoa(valor)}
                    >
                      {rotulo}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {pessoasFiltradas.length === 0 ? (
              <p className="rr-muted">Nenhum perfil encontrado com esses filtros.</p>
            ) : (
              <div className="rr-search-list">
                {pessoasFiltradas.map((user) => (
                  <button
                    key={user.id}
                    type="button"
                    className="rr-search-item"
                    onClick={() => onIrParaPerfil(user.id)}
                  >
                    <div className="rr-search-avatar">{user.nome.charAt(0).toUpperCase()}</div>
                    <div>
                      <strong>{user.nome}</strong>
                      <span className="rr-muted">{user.bio || 'Sem resumo de gosto'}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
