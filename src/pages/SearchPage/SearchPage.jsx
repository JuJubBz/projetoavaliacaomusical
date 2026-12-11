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
  onIrParaPerfil,
  onIrParaArtista,
  onIrParaObra,
  onAvaliarObra,
}) {
  const { exigirLogin } = useAuth();
  const [resultados, setResultados] = useState({ usuarios: [], artistas: [], obras: [] });
  const [deezerResultados, setDeezerResultados] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [importandoChave, setImportandoChave] = useState('');
  const [tocandoUrl, setTocandoUrl] = useState('');
  const audioRef = useRef(null);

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

  return (
    <section className="rr-search-page">
      <h1 className="page-title">Resultados para “{termoBusca || '...'}”</h1>
      {carregando && <p>Buscando no RiffReview e no Deezer...</p>}

      {!carregando && (
        <div className="rr-search-groups">
          {/* Catálogo Deezer */}
          {deezerResultados.length > 0 && (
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

          {/* Álbuns e Músicas locais */}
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

          {/* Perfis pessoais */}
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
        </div>
      )}
    </section>
  );
}
