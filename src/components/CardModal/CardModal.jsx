import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import './CardModal.css';

/**
 * Tela/Modal "Card aberto":
 * - Exibe texto completo, nota, autor, botões de voto/curtida e link para a página da obra (RF30).
 * - Toca um trecho de 30s da música avaliada via preview do Deezer (RF15).
 * - Permite compartilhar o link direto do card (RF31).
 * - Se o usuário logado for o autor da avaliação, permite editar nota/texto (RF17)
 *   e excluir com confirmação (RF18).
 */
export function CardModal({
  avaliacao,
  modoEdicaoInicial = false,
  onFechar,
  onCurtir,
  onAvaliacaoAtualizada,
  onAvaliacaoExcluida,
  onIrParaAutor,
  onIrParaArtista,
  onIrParaObra,
  onAvaliarTambem,
  onSelecionarOutroCard,
}) {
  const { usuario, exigirLogin } = useAuth();
  const [relacionadas, setRelacionadas] = useState([]);
  const [erroAudio, setErroAudio] = useState(false);

  // RF31 - Compartilhar link
  const [copiado, setCopiado] = useState(false);

  // RF17 - Editar avaliação própria
  const [editando, setEditando] = useState(false);
  const [notaEdit, setNotaEdit] = useState(5);
  const [textoEdit, setTextoEdit] = useState('');
  const [salvandoEdicao, setSalvandoEdicao] = useState(false);
  const [erroAcao, setErroAcao] = useState('');

  // RF18 - Excluir avaliação própria
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);
  const [excluindo, setExcluindo] = useState(false);

  const ehAutor =
    Boolean(usuario && avaliacao) && Number(usuario.id) === Number(avaliacao.autorId);

  useEffect(() => {
    if (!avaliacao) return;
    let ativo = true;
    setErroAudio(false);
    setCopiado(false);
    setConfirmandoExclusao(false);
    setErroAcao('');
    setNotaEdit(avaliacao.nota);
    setTextoEdit(avaliacao.texto);
    setEditando(Boolean(modoEdicaoInicial && ehAutor));

    api
      .listarAvaliacoesPorObra(avaliacao.obraId)
      .then((lista) => {
        if (ativo) {
          setRelacionadas(lista.filter((item) => item.id !== avaliacao.id));
        }
      })
      .catch(() => {
        if (ativo) setRelacionadas([]);
      });

    return () => {
      ativo = false;
    };
  }, [avaliacao, modoEdicaoInicial, ehAutor]);

  if (!avaliacao) return null;

  const renderEstrelas = (nota) => '★'.repeat(nota) + '☆'.repeat(5 - nota);

  const handleCurtir = () => {
    exigirLogin(() => onCurtir(avaliacao.id));
  };

  const handleAvaliarTambem = () => {
    exigirLogin(() => {
      onFechar();
      onAvaliarTambem(avaliacao.obraId);
    });
  };

  const handleCompartilhar = async () => {
    const url = new URL(window.location.origin + window.location.pathname);
    url.searchParams.set('card', String(avaliacao.id));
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

  const handleSalvarEdicao = async (e) => {
    e.preventDefault();
    if (!usuario) return;
    setErroAcao('');
    setSalvandoEdicao(true);

    try {
      const atualizada = await api.atualizarAvaliacao(
        {
          id: avaliacao.id,
          nota: Number(notaEdit),
          texto: textoEdit,
        },
        usuario.id,
      );
      setEditando(false);
      if (onAvaliacaoAtualizada) {
        onAvaliacaoAtualizada(atualizada);
      }
    } catch (err) {
      setErroAcao(err.message || 'Não foi possível atualizar a avaliação.');
    } finally {
      setSalvandoEdicao(false);
    }
  };

  const handleConfirmarExclusao = async () => {
    if (!usuario) return;
    setErroAcao('');
    setExcluindo(true);

    try {
      await api.excluirAvaliacao(avaliacao.id, usuario.id);
      if (onAvaliacaoExcluida) {
        onAvaliacaoExcluida(avaliacao.id);
      } else {
        onFechar();
      }
    } catch (err) {
      setErroAcao(err.message || 'Não foi possível excluir a avaliação.');
      setExcluindo(false);
    }
  };

  return (
    <div className="rr-modal-backdrop" onClick={onFechar} role="dialog" aria-modal="true">
      <div className="rr-card-modal" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="rr-modal-close"
          onClick={onFechar}
          aria-label="Fechar card"
        >
          ✕
        </button>

        <div className="rr-card-modal-grid">
          {/* Coluna esquerda: Capa + Player do trecho Deezer */}
          <div className="rr-card-modal-media">
            <img
              src={avaliacao.obraCapaUrl || 'https://picsum.photos/seed/music-placeholder/400/400'}
              alt={`Capa de ${avaliacao.obraTitulo}`}
              className="rr-card-modal-cover"
            />

            <div className="rr-audio-box">
              <span className="rr-audio-label">Prévia de 30s • Deezer</span>
              {avaliacao.obraTrechoAudioUrl && !erroAudio ? (
                <audio
                  key={avaliacao.obraTrechoAudioUrl}
                  controls
                  autoPlay
                  src={avaliacao.obraTrechoAudioUrl}
                  className="rr-audio-el"
                  onError={() => setErroAudio(true)}
                >
                  Seu navegador não suporta áudio.
                </audio>
              ) : (
                <div className="rr-audio-placeholder">
                  <span className="rr-audio-note">
                    {erroAudio
                      ? 'Não foi possível carregar o preview desta faixa no momento.'
                      : 'Trecho de áudio indisponível para esta obra.'}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Coluna direita: Detalhes completos e ações */}
          <div className="rr-card-modal-content">
            <div className="rr-card-modal-meta">
              <span className="rr-pill">{avaliacao.obraTipo}</span>
              <span className="rr-pill">{avaliacao.obraGenero}</span>
            </div>

            <button
              type="button"
              className="rr-card-modal-title-btn"
              onClick={() => {
                onFechar();
                onIrParaObra(avaliacao.obraId);
              }}
              title="Ver detalhes, faixas e distribuição de notas desta obra"
            >
              <h2 className="rr-card-modal-title">{avaliacao.obraTitulo}</h2>
            </button>

            <div>
              <button
                type="button"
                className="rr-link-btn"
                onClick={() => {
                  onFechar();
                  onIrParaArtista(avaliacao.artistaId);
                }}
              >
                Artista: <strong>{avaliacao.artistaNome}</strong>
              </button>
              {' • '}
              <button
                type="button"
                className="rr-link-btn"
                onClick={() => {
                  onFechar();
                  onIrParaObra(avaliacao.obraId);
                }}
              >
                Ver página da obra →
              </button>
            </div>

            {/* Modo Edição (RF17) ou Exibição */}
            {editando ? (
              <form className="rr-edit-review-box" onSubmit={handleSalvarEdicao}>
                <h3>Editar sua avaliação</h3>
                <div className="rr-star-picker" role="radiogroup" aria-label="Nota em estrelas">
                  {[1, 2, 3, 4, 5].map((valor) => (
                    <button
                      key={valor}
                      type="button"
                      className={`rr-star-btn ${valor <= notaEdit ? 'selected' : ''}`}
                      onClick={() => setNotaEdit(valor)}
                      aria-label={`${valor} estrelas`}
                    >
                      ★
                    </button>
                  ))}
                  <span className="rr-star-label">{notaEdit} de 5</span>
                </div>

                <label className="rr-field">
                  <span>Texto da avaliação</span>
                  <textarea
                    rows={4}
                    required
                    minLength={5}
                    maxLength={1500}
                    value={textoEdit}
                    onChange={(e) => setTextoEdit(e.target.value)}
                  />
                </label>

                {erroAcao && <p className="rr-login-error">{erroAcao}</p>}

                <div className="rr-confirm-delete-actions">
                  <button
                    type="button"
                    className="btn btn-outline rr-btn-sm"
                    onClick={() => {
                      setEditando(false);
                      setErroAcao('');
                    }}
                    disabled={salvandoEdicao}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary rr-btn-sm"
                    disabled={salvandoEdicao}
                  >
                    {salvandoEdicao ? 'Salvando...' : 'Salvar alterações'}
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="stars rr-modal-stars">{renderEstrelas(avaliacao.nota)}</div>
                <p className="rr-card-modal-text">{avaliacao.texto}</p>
              </>
            )}

            <div className="rr-card-modal-author">
              Avaliado por{' '}
              <button
                type="button"
                className="rr-link-btn"
                onClick={() => {
                  onFechar();
                  onIrParaAutor(avaliacao.autorId);
                }}
              >
                <strong>{avaliacao.autorNome}</strong>
              </button>
            </div>

            {/* Ações públicas: Curtir, Avaliar também, Compartilhar (RF31) */}
            <div className="rr-card-modal-actions">
              <button type="button" className="btn btn-outline" onClick={handleCurtir}>
                ♥ Curtir / Votar ({avaliacao.curtidas})
              </button>
              <button type="button" className="btn btn-primary" onClick={handleAvaliarTambem}>
                Avaliar também
              </button>
              <button type="button" className="btn btn-outline" onClick={handleCompartilhar}>
                {copiado ? '✓ Link copiado!' : '🔗 Compartilhar'}
              </button>
            </div>

            {/* Barra de gerenciamento do autor (RF17 / RF18) */}
            {ehAutor && !editando && !confirmandoExclusao && (
              <div className="rr-owner-bar">
                <span className="rr-owner-bar-label">Sua avaliação</span>
                <button
                  type="button"
                  className="btn btn-outline rr-btn-sm"
                  onClick={() => {
                    setNotaEdit(avaliacao.nota);
                    setTextoEdit(avaliacao.texto);
                    setEditando(true);
                  }}
                >
                  ✏️ Editar
                </button>
                <button
                  type="button"
                  className="btn btn-danger-outline rr-btn-sm"
                  onClick={() => setConfirmandoExclusao(true)}
                >
                  🗑️ Excluir
                </button>
              </div>
            )}

            {/* Confirmação de exclusão (RF18) */}
            {ehAutor && confirmandoExclusao && (
              <div className="rr-confirm-delete-box">
                <p>
                  Tem certeza que deseja excluir esta avaliação? Esta ação não pode ser desfeita.
                </p>
                {erroAcao && <p className="rr-login-error">{erroAcao}</p>}
                <div className="rr-confirm-delete-actions">
                  <button
                    type="button"
                    className="btn btn-outline rr-btn-sm"
                    onClick={() => {
                      setConfirmandoExclusao(false);
                      setErroAcao('');
                    }}
                    disabled={excluindo}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger rr-btn-sm"
                    onClick={handleConfirmarExclusao}
                    disabled={excluindo}
                  >
                    {excluindo ? 'Excluindo...' : 'Confirmar exclusão'}
                  </button>
                </div>
              </div>
            )}

            {/* Mais avaliações da mesma obra */}
            <div className="rr-related-section">
              <h3>Mais avaliações desta obra</h3>
              {relacionadas.length === 0 ? (
                <p className="rr-related-empty">
                  Ainda não há outras avaliações para esta obra. Seja o próximo a avaliar!
                </p>
              ) : (
                <ul className="rr-related-list">
                  {relacionadas.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        className="rr-related-item"
                        onClick={() => onSelecionarOutroCard(item)}
                      >
                        <span className="stars">{renderEstrelas(item.nota)}</span>
                        <span className="rr-related-snippet">{item.texto}</span>
                        <span className="rr-related-author">por {item.autorNome}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
