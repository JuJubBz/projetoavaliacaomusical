import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import './CreateReviewPage.css';

/**
 * Tela "+ Avaliar" (RF16):
 * - Busca álbuns, músicas e artistas reais no Deezer e importa para o Supabase PostgreSQL;
 * - Também permite cadastrar manualmente um álbum ou música independente;
 * - Publica a avaliação com nota de 1 a 5 estrelas e texto.
 */
export function CreateReviewPage({ obraIdInicial, obraInicial, onPublicado, onCancelar }) {
  const { usuario, abrirLogin } = useAuth();
  const [modoObra, setModoObra] = useState('deezer'); // 'deezer' | 'manual'
  const [obraSelecionada, setObraSelecionada] = useState(obraInicial || null);

  // Busca Deezer
  const [termoBusca, setTermoBusca] = useState('');
  const [resultadosDeezer, setResultadosDeezer] = useState([]);
  const [buscando, setBuscando] = useState(false);
  const [importandoId, setImportandoId] = useState(null);
  const [tocandoUrl, setTocandoUrl] = useState('');
  const audioRef = useRef(null);

  // Cadastro manual de álbum/música
  const [manual, setManual] = useState({
    titulo: '',
    tipo: 'ALBUM',
    artistaNome: '',
    genero: '',
    anoLancamento: '',
    capaUrl: '',
  });

  // Dados da avaliação
  const [nota, setNota] = useState(5);
  const [texto, setTexto] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (obraInicial) {
      setObraSelecionada(obraInicial);
      return;
    }
    if (obraIdInicial) {
      api
        .buscarObraPorId(obraIdInicial)
        .then((obra) => setObraSelecionada(obra))
        .catch(() => {});
    }
  }, [obraIdInicial, obraInicial]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const handleBuscarDeezer = async (e) => {
    if (e) e.preventDefault();
    if (!termoBusca.trim()) return;
    setErro('');
    setBuscando(true);
    try {
      const lista = await api.buscarDeezer(termoBusca);
      setResultadosDeezer(lista);
    } catch (err) {
      setErro(err.message || 'Erro ao buscar no catálogo Deezer.');
    } finally {
      setBuscando(false);
    }
  };

  const togglePreview = (url) => {
    if (!url) return;
    if (tocandoUrl === url && audioRef.current) {
      audioRef.current.pause();
      setTocandoUrl('');
      return;
    }
    if (audioRef.current) audioRef.current.pause();
    const audio = new Audio(url);
    audio.onended = () => setTocandoUrl('');
    audio.play().catch(() => setTocandoUrl(''));
    audioRef.current = audio;
    setTocandoUrl(url);
  };

  const handleSelecionarDeezer = async (item) => {
    setErro('');
    setImportandoId(`${item.tipo}-${item.deezerId}`);
    try {
      const obraSalva = await api.importarObraDeezer(item);
      setObraSelecionada(obraSalva);
    } catch (err) {
      setErro(err.message || 'Não foi possível importar a obra.');
    } finally {
      setImportandoId(null);
    }
  };

  const handlePublicar = async (e) => {
    e.preventDefault();
    if (!usuario) {
      abrirLogin();
      return;
    }

    setErro('');
    setSalvando(true);

    try {
      let obraDestino = obraSelecionada;

      if (!obraDestino && modoObra === 'manual') {
        if (!manual.titulo.trim() || !manual.artistaNome.trim()) {
          setErro('Informe o título da obra e o nome do artista.');
          setSalvando(false);
          return;
        }
        obraDestino = await api.cadastrarObraManual({
          titulo: manual.titulo,
          tipo: manual.tipo,
          artistaNome: manual.artistaNome,
          genero: manual.genero,
          anoLancamento: manual.anoLancamento ? Number(manual.anoLancamento) : null,
          capaUrl: manual.capaUrl,
        });
      }

      if (!obraDestino?.id) {
        setErro('Selecione um álbum/música do Deezer ou preencha o cadastro manual.');
        setSalvando(false);
        return;
      }

      await api.criarAvaliacao({
        autorId: usuario.id,
        obraId: obraDestino.id,
        nota: Number(nota),
        texto,
      });

      onPublicado(usuario.id);
    } catch (err) {
      setErro(err.message || 'Não foi possível publicar sua avaliação.');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <section className="rr-create-page">
      <h1 className="page-title">Nova avaliação</h1>
      <p className="rr-create-subtitle">
        Escolha um álbum ou música do catálogo Deezer (ou cadastre manualmente) e publique sua nota.
      </p>

      <div className="rr-create-card">
        {obraSelecionada ? (
          <div className="rr-selected-work-box">
            <img
              src={obraSelecionada.capaUrl || 'https://picsum.photos/seed/music-placeholder/200/200'}
              alt={obraSelecionada.titulo}
            />
            <div className="rr-selected-work-info">
              <span className="rr-pill" style={{ width: 'fit-content' }}>
                {obraSelecionada.tipo}
              </span>
              <strong>{obraSelecionada.titulo}</strong>
              <span className="rr-muted">
                {obraSelecionada.artistaNome} • {obraSelecionada.genero}
              </span>
            </div>
            <button
              type="button"
              className="btn btn-outline rr-btn-sm"
              onClick={() => setObraSelecionada(null)}
            >
              Trocar obra
            </button>
          </div>
        ) : (
          <>
            <div className="rr-source-tabs">
              <button
                type="button"
                className={`rr-source-tab ${modoObra === 'deezer' ? 'active' : ''}`}
                onClick={() => setModoObra('deezer')}
              >
                Buscar no Deezer
              </button>
              <button
                type="button"
                className={`rr-source-tab ${modoObra === 'manual' ? 'active' : ''}`}
                onClick={() => setModoObra('manual')}
              >
                Cadastrar álbum/música manualmente
              </button>
            </div>

            {modoObra === 'deezer' ? (
              <>
                <form className="rr-deezer-search-bar" onSubmit={handleBuscarDeezer}>
                  <input
                    type="text"
                    placeholder="Digite o nome do álbum, música ou artista..."
                    value={termoBusca}
                    onChange={(e) => setTermoBusca(e.target.value)}
                  />
                  <button type="submit" className="btn btn-primary" disabled={buscando}>
                    {buscando ? 'Buscando...' : 'Buscar'}
                  </button>
                </form>

                {resultadosDeezer.length > 0 && (
                  <div className="rr-deezer-results">
                    {resultadosDeezer.map((item) => {
                      const chave = `${item.tipo}-${item.deezerId}`;
                      return (
                        <div key={chave} className="rr-deezer-option">
                          <img
                            src={item.capaUrl || 'https://picsum.photos/seed/music-placeholder/100/100'}
                            alt={item.titulo}
                          />
                          <div className="rr-deezer-option-info">
                            <strong>{item.titulo}</strong>
                            <span>
                              {item.artistaNome} • {item.tipo}
                            </span>
                          </div>
                          {item.trechoAudioUrl && (
                            <button
                              type="button"
                              className={`rr-play-mini-btn ${tocandoUrl === item.trechoAudioUrl ? 'playing' : ''}`}
                              onClick={() => togglePreview(item.trechoAudioUrl)}
                              title="Ouvir prévia de 30s"
                            >
                              {tocandoUrl === item.trechoAudioUrl ? '⏸' : '▶'}
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-primary rr-btn-sm"
                            disabled={importandoId === chave}
                            onClick={() => handleSelecionarDeezer(item)}
                          >
                            {importandoId === chave ? '...' : 'Selecionar'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              <div className="rr-manual-grid">
                <label className="rr-field">
                  <span>Tipo</span>
                  <select
                    value={manual.tipo}
                    onChange={(e) => setManual({ ...manual, tipo: e.target.value })}
                  >
                    <option value="ALBUM">Álbum / EP</option>
                    <option value="MUSICA">Música / Single</option>
                  </select>
                </label>

                <label className="rr-field">
                  <span>Título *</span>
                  <input
                    type="text"
                    placeholder="Ex.: Clube da Esquina"
                    value={manual.titulo}
                    onChange={(e) => setManual({ ...manual, titulo: e.target.value })}
                  />
                </label>

                <label className="rr-field">
                  <span>Artista / Banda *</span>
                  <input
                    type="text"
                    placeholder="Ex.: Milton Nascimento & Lô Borges"
                    value={manual.artistaNome}
                    onChange={(e) => setManual({ ...manual, artistaNome: e.target.value })}
                  />
                </label>

                <label className="rr-field">
                  <span>Gênero</span>
                  <input
                    type="text"
                    placeholder="Ex.: MPB, Rock, Hip-Hop..."
                    value={manual.genero}
                    onChange={(e) => setManual({ ...manual, genero: e.target.value })}
                  />
                </label>

                <label className="rr-field">
                  <span>Ano de lançamento</span>
                  <input
                    type="number"
                    min="1900"
                    max="2026"
                    placeholder="Ex.: 1972"
                    value={manual.anoLancamento}
                    onChange={(e) => setManual({ ...manual, anoLancamento: e.target.value })}
                  />
                </label>

                <label className="rr-field">
                  <span>URL da capa (opcional)</span>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={manual.capaUrl}
                    onChange={(e) => setManual({ ...manual, capaUrl: e.target.value })}
                  />
                </label>
              </div>
            )}
          </>
        )}

        <form onSubmit={handlePublicar} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <span style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600, marginBottom: 6 }}>
              Sua nota
            </span>
            <div className="rr-star-picker" role="radiogroup" aria-label="Nota em estrelas">
              {[1, 2, 3, 4, 5].map((valor) => (
                <button
                  key={valor}
                  type="button"
                  className={`rr-star-btn ${valor <= nota ? 'selected' : ''}`}
                  onClick={() => setNota(valor)}
                  aria-label={`${valor} estrelas`}
                >
                  ★
                </button>
              ))}
              <span className="rr-star-label">{nota} de 5</span>
            </div>
          </div>

          <label className="rr-field">
            <span>O que você achou dessa obra?</span>
            <textarea
              rows={5}
              required
              minLength={5}
              maxLength={1500}
              placeholder="Escreva sua opinião sobre produção, letras, faixas favoritas..."
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
            />
          </label>

          {erro && <p className="rr-login-error">{erro}</p>}

          <div className="rr-create-actions">
            <button type="button" className="btn btn-outline" onClick={onCancelar}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={salvando}>
              {salvando ? 'Publicando...' : 'Publicar avaliação'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
