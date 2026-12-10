import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import './CreateReviewPage.css';

/**
 * Tela "Criar avaliação":
 * - Permite buscar qualquer música, álbum ou artista diretamente no catálogo do Deezer
 *   (ou escolher entre obras já cadastradas).
 * - Exibe capa oficial e player de preview de 30s da obra selecionada antes de publicar.
 * - Salva a avaliação e redireciona para o Perfil pessoal.
 */
export function CreateReviewPage({ obraIdInicial, obraInicial, onPublicado, onCancelar }) {
  const { usuario, exigirLogin } = useAuth();
  const [obrasLocais, setObrasLocais] = useState([]);
  const [obraSelecionada, setObraSelecionada] = useState(obraInicial || null);

  const [termoBusca, setTermoBusca] = useState('');
  const [tipoFiltro, setTipoFiltro] = useState('');
  const [resultadosDeezer, setResultadosDeezer] = useState([]);
  const [buscando, setBuscando] = useState(false);
  const [importando, setImportando] = useState(false);

  const [nota, setNota] = useState(5);
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  // Carrega obras já existentes no banco local para sugestões iniciais
  useEffect(() => {
    api
      .listarObras()
      .then((lista) => setObrasLocais(lista))
      .catch(() => setObrasLocais([]));
  }, []);

  // Caso venha de um Card aberto ("Avaliar também") ou Perfil do Artista
  useEffect(() => {
    if (obraInicial) {
      setObraSelecionada(obraInicial);
      return;
    }
    if (!obraIdInicial) return;

    api
      .buscarObraPorId(obraIdInicial)
      .then((obra) => setObraSelecionada(obra))
      .catch(() => {});
  }, [obraIdInicial, obraInicial]);

  // Busca com debounce na API do Deezer
  useEffect(() => {
    const q = termoBusca.trim();
    if (q.length < 2) {
      setResultadosDeezer([]);
      setBuscando(false);
      return;
    }

    let ativo = true;
    setBuscando(true);

    const timer = setTimeout(() => {
      api
        .buscarDeezer(q, tipoFiltro)
        .then((lista) => {
          if (ativo) setResultadosDeezer(lista);
        })
        .catch(() => {
          if (ativo) setResultadosDeezer([]);
        })
        .finally(() => {
          if (ativo) setBuscando(false);
        });
    }, 350);

    return () => {
      ativo = false;
      clearTimeout(timer);
    };
  }, [termoBusca, tipoFiltro]);

  const handleSelecionarDeezer = async (item) => {
    setErro('');
    setImportando(true);
    try {
      const obraPersistida = await api.importarObraDeezer(item);
      setObraSelecionada(obraPersistida);
      setTermoBusca('');
      setResultadosDeezer([]);
    } catch (err) {
      setErro(err.message || 'Não foi possível carregar os detalhes desta obra no Deezer.');
    } finally {
      setImportando(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro('');

    if (!usuario) {
      exigirLogin(() => {});
      return;
    }

    if (!obraSelecionada?.id) {
      setErro('Selecione uma música, álbum ou artista antes de publicar.');
      return;
    }

    setEnviando(true);
    try {
      await api.criarAvaliacao({
        autorId: usuario.id,
        obraId: Number(obraSelecionada.id),
        nota: Number(nota),
        texto,
      });
      onPublicado(usuario.id);
    } catch (err) {
      setErro(err.message || 'Erro ao publicar avaliação.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section className="rr-create-review">
      <div className="rr-create-card">
        <h1 className="page-title">Criar avaliação</h1>
        <p className="page-subtitle">
          Busque qualquer música, álbum ou artista no Deezer, ouça o trecho e dê sua nota.
        </p>

        <form className="rr-create-form" onSubmit={handleSubmit}>
          {/* Obra selecionada ou buscador Deezer */}
          {obraSelecionada ? (
            <div className="rr-selected-work">
              <div className="rr-selected-work-top">
                <img
                  src={obraSelecionada.capaUrl || 'https://picsum.photos/seed/music-placeholder/200/200'}
                  alt={obraSelecionada.titulo}
                  className="rr-selected-work-cover"
                />
                <div className="rr-selected-work-info">
                  <span className="rr-pill" style={{ alignSelf: 'flex-start' }}>
                    {obraSelecionada.tipo} • {obraSelecionada.genero}
                  </span>
                  <strong>{obraSelecionada.titulo}</strong>
                  <span>
                    {obraSelecionada.artistaNome}
                    {obraSelecionada.anoLancamento ? ` • ${obraSelecionada.anoLancamento}` : ''}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-outline rr-btn-sm"
                  onClick={() => setObraSelecionada(null)}
                >
                  Trocar
                </button>
              </div>

              {obraSelecionada.trechoAudioUrl && (
                <audio
                  controls
                  src={obraSelecionada.trechoAudioUrl}
                  className="rr-selected-audio"
                >
                  Seu navegador não suporta áudio.
                </audio>
              )}
            </div>
          ) : (
            <div className="rr-deezer-search-box">
              <label className="rr-field">
                <span>Buscar obra no catálogo Deezer</span>
                <input
                  type="search"
                  value={termoBusca}
                  onChange={(e) => setTermoBusca(e.target.value)}
                  placeholder="Digite o nome da música, álbum ou artista (ex.: Daft Punk, Djavan...)"
                  disabled={importando}
                />
              </label>

              <div className="rr-type-pills" role="group" aria-label="Filtrar busca no Deezer">
                {[
                  { valor: '', label: 'Todos' },
                  { valor: 'MUSICA', label: 'Músicas' },
                  { valor: 'ALBUM', label: 'Álbuns' },
                  { valor: 'ARTISTA', label: 'Artistas' },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    className={`rr-type-pill ${tipoFiltro === opt.valor ? 'active' : ''}`}
                    onClick={() => setTipoFiltro(opt.valor)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {(buscando || importando) && (
                <p className="rr-muted">
                  {importando ? 'Importando dados e preview do Deezer...' : 'Buscando no Deezer...'}
                </p>
              )}

              {!buscando && !importando && resultadosDeezer.length > 0 && (
                <div className="rr-deezer-results">
                  {resultadosDeezer.map((item) => (
                    <button
                      key={`${item.tipo}-${item.deezerId}`}
                      type="button"
                      className="rr-deezer-option"
                      onClick={() => handleSelecionarDeezer(item)}
                    >
                      <img
                        src={item.capaUrl || 'https://picsum.photos/seed/music-placeholder/100/100'}
                        alt={item.titulo}
                        className="rr-deezer-option-cover"
                      />
                      <div className="rr-deezer-option-info">
                        <strong>{item.titulo}</strong>
                        <span>
                          {item.artistaNome} • {item.tipo}
                          {item.trechoAudioUrl ? ' • 🔊 Preview' : ''}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {!buscando && termoBusca.trim().length < 2 && obrasLocais.length > 0 && (
                <div className="rr-deezer-results">
                  {obrasLocais.map((obra) => (
                    <button
                      key={obra.id}
                      type="button"
                      className="rr-deezer-option"
                      onClick={() => setObraSelecionada(obra)}
                    >
                      <img
                        src={obra.capaUrl || 'https://picsum.photos/seed/music-placeholder/100/100'}
                        alt={obra.titulo}
                        className="rr-deezer-option-cover"
                      />
                      <div className="rr-deezer-option-info">
                        <strong>{obra.titulo}</strong>
                        <span>
                          {obra.artistaNome} • {obra.tipo} (em destaque)
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="rr-field">
            <span>Nota (1 a 5 estrelas)</span>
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
            <span>Sua opinião</span>
            <textarea
              rows={5}
              required
              minLength={5}
              maxLength={1500}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="O que achou da produção, letra, melodia ou atmosfera?"
            />
          </label>

          {erro && <p className="rr-login-error">{erro}</p>}

          <div className="rr-create-actions">
            <button type="button" className="btn btn-outline" onClick={onCancelar}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={enviando || importando}>
              {enviando ? 'Publicando...' : 'Publicar avaliação'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
