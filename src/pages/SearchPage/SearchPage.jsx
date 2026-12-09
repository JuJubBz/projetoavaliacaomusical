import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import './SearchPage.css';

/**
 * Tela "Busca" (PDF pág. 3):
 * Encontra perfis pessoais, artistas, álbuns e músicas a partir da barra do topo.
 */
export function SearchPage({ termoBusca, onIrParaPerfil, onIrParaArtista, onAvaliarObra }) {
  const [resultados, setResultados] = useState({ usuarios: [], artistas: [], obras: [] });
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    if (!termoBusca?.trim()) {
      setResultados({ usuarios: [], artistas: [], obras: [] });
      return;
    }

    let ativo = true;
    setCarregando(true);

    api
      .buscar(termoBusca)
      .then((dados) => {
        if (ativo) setResultados(dados);
      })
      .catch(() => {
        if (ativo) setResultados({ usuarios: [], artistas: [], obras: [] });
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [termoBusca]);

  return (
    <section className="rr-search-page">
      <h1 className="page-title">Resultados para “{termoBusca || '...'}”</h1>
      {carregando && <p>Buscando...</p>}

      {!carregando && (
        <div className="rr-search-groups">
          {/* Artistas */}
          <div className="rr-search-group">
            <h2>Artistas ({resultados.artistas.length})</h2>
            {resultados.artistas.length === 0 ? (
              <p className="rr-muted">Nenhum artista encontrado.</p>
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

          {/* Álbuns e Músicas */}
          <div className="rr-search-group">
            <h2>Álbuns e Músicas ({resultados.obras.length})</h2>
            {resultados.obras.length === 0 ? (
              <p className="rr-muted">Nenhuma obra encontrada.</p>
            ) : (
              <div className="rr-search-list">
                {resultados.obras.map((obra) => (
                  <div key={obra.id} className="rr-search-item rr-search-item-row">
                    <img src={obra.capaUrl} alt={obra.titulo} className="rr-search-thumb" />
                    <div className="rr-search-info">
                      <strong>{obra.titulo}</strong>
                      <span className="rr-muted">
                        {obra.artistaNome} • {obra.tipo} • ★ {obra.notaMedia}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline rr-btn-sm"
                      onClick={() => onAvaliarObra(obra.id)}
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
