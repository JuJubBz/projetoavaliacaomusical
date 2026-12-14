import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import './SearchPage.css';

/**
 * Tela "Busca":
 * Encontra perfis pessoais, artistas, álbuns e músicas tanto no banco local
 * quanto diretamente no catálogo do Deezer, permitindo abrir a página da obra (RF30)
 * ou avaliar diretamente.
 */
export function SearchPage({
  termoBusca,
  onBuscar,
  onIrParaPerfil,
  onIrParaArtista,
  onIrParaObra,
  onAvaliarObra,
}) {
  const { exigirLogin } = useAuth();
  const [campoBusca, setCampoBusca] = useState(termoBusca || '');
  const [aba, setAba] = useState('todas');
  const [resultados, setResultados] = useState({ usuarios: [], artistas: [], obras: [] });
  const [deezerResultados, setDeezerResultados] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [importandoChave, setImportandoChave] = useState('');
  const [tocandoUrl, setTocandoUrl] = useState('');
  const audioRef = useRef(null);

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

  const totalGeral =
    deezerResultados.length +
    resultados.artistas.length +
    resultados.obras.length +
    resultados.usuarios.length;

  const ABAS = [
    { id: 'todas', rotulo: `Todas (${totalGeral})` },
    { id: 'deezer', rotulo: `Deezer (${deezerResultados.length})` },
    { id: 'artistas', rotulo: `Artistas (${resultados.artistas.length})` },
    { id: 'obras', rotulo: `Obras (${resultados.obras.length})` },
    { id: 'pessoas', rotulo: `Pessoas (${resultados.usuarios.length})` },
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

          {/* Artistas locais */}
          {mostrar('artistas') && (
            <div className="rr-search-group">
            <h2>Artistas no RiffReview ({resultados.artistas.length})</h2>
            {resultados.artistas.length === 0 ? (
              <p className="rr-muted">Nenhum artista local encontrado.</p>
            ) : (
              <div className="rr-search-list">
                {resultados.artistas.map((art) => (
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

          {/* Perfis pessoais */}
          {mostrar('pessoas') && (
            <div className="rr-search-group">
            <h2>Perfis pessoais ({resultados.usuarios.length})</h2>
            {resultados.usuarios.length === 0 ? (
              <p className="rr-muted">Nenhum perfil encontrado.</p>
            ) : (
              <div className="rr-search-list">
                {resultados.usuarios.map((user) => (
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
