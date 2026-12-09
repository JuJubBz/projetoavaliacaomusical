import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import './CardModal.css';

/**
 * Tela/Modal "Card aberto" (PDF pág. 3):
 * - No celular abre em tela inteira; no computador é um popup grande sobre a grade.
 * - Exibe texto completo, nota, autor, botões de voto/curtida.
 * - Toca um trecho da música avaliada (player placeholder se não houver URL real).
 * - Botão "Avaliar também" para a mesma obra.
 * - Abaixo, lista mais avaliações da mesma música/álbum.
 */
export function CardModal({
  avaliacao,
  onFechar,
  onCurtir,
  onIrParaAutor,
  onIrParaArtista,
  onAvaliarTambem,
  onSelecionarOutroCard,
}) {
  const { exigirLogin } = useAuth();
  const [relacionadas, setRelacionadas] = useState([]);
  const [tocandoPlaceholder, setTocandoPlaceholder] = useState(false);

  useEffect(() => {
    if (!avaliacao) return;
    let ativo = true;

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
      setTocandoPlaceholder(false);
    };
  }, [avaliacao]);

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
          {/* Coluna esquerda: Capa + Player do trecho */}
          <div className="rr-card-modal-media">
            <img
              src={avaliacao.obraCapaUrl || 'https://picsum.photos/seed/music-placeholder/400/400'}
              alt={`Capa de ${avaliacao.obraTitulo}`}
              className="rr-card-modal-cover"
            />

            <div className="rr-audio-box">
              <span className="rr-audio-label">Trecho da música avaliada</span>
              {avaliacao.obraTrechoAudioUrl ? (
                <audio controls autoPlay src={avaliacao.obraTrechoAudioUrl} className="rr-audio-el">
                  Seu navegador não suporta áudio.
                </audio>
              ) : (
                <div className="rr-audio-placeholder">
                  <button
                    type="button"
                    className="btn btn-primary rr-btn-sm"
                    onClick={() => setTocandoPlaceholder((prev) => !prev)}
                  >
                    {tocandoPlaceholder ? '⏸ Pausar trecho' : '▶ Ouvir trecho (30s)'}
                  </button>
                  <span className="rr-audio-note">
                    {tocandoPlaceholder
                      ? 'Reproduzindo preview (placeholder — conectar API musical)'
                      : 'Preview pronto para integração de áudio'}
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

            <h2 className="rr-card-modal-title">{avaliacao.obraTitulo}</h2>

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

            <div className="stars rr-modal-stars">{renderEstrelas(avaliacao.nota)}</div>

            <p className="rr-card-modal-text">{avaliacao.texto}</p>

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

            <div className="rr-card-modal-actions">
              <button type="button" className="btn btn-outline" onClick={handleCurtir}>
                ♥ Curtir / Votar ({avaliacao.curtidas})
              </button>
              <button type="button" className="btn btn-primary" onClick={handleAvaliarTambem}>
                Avaliar também
              </button>
            </div>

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
