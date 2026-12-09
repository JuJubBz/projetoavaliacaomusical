import { useAuth } from '../../context/AuthContext';
import './ReviewCard.css';

/**
 * Card de Avaliação (unidade visual principal do RiffReview).
 * Exibe: Capa da obra, nota de 1 a 5 estrelas (#15803D), trecho da opinião, autor e curtidas.
 */
export function ReviewCard({ avaliacao, onAbrir, onCurtir }) {
  const { exigirLogin } = useAuth();

  const renderEstrelas = (nota) => '★'.repeat(nota) + '☆'.repeat(5 - nota);

  const handleCurtirClick = (e) => {
    e.stopPropagation();
    exigirLogin(() => onCurtir(avaliacao.id));
  };

  return (
    <article
      className="rr-card"
      onClick={() => onAbrir(avaliacao)}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onAbrir(avaliacao);
        }
      }}
      role="button"
      aria-label={`Abrir avaliação de ${avaliacao.obraTitulo}`}
    >
      <div className="rr-card-cover-wrap">
        <img
          src={avaliacao.obraCapaUrl || 'https://picsum.photos/seed/music-placeholder/400/400'}
          alt={`Capa de ${avaliacao.obraTitulo}`}
          className="rr-card-cover"
          loading="lazy"
        />
        <span className="rr-card-badge">{avaliacao.obraTipo}</span>
      </div>

      <div className="rr-card-body">
        <h3 className="rr-card-title">{avaliacao.obraTitulo}</h3>
        <p className="rr-card-artist">{avaliacao.artistaNome}</p>

        <div className="stars" aria-label={`Nota ${avaliacao.nota} de 5`}>
          {renderEstrelas(avaliacao.nota)}
        </div>

        <p className="rr-card-text">{avaliacao.texto}</p>

        <div className="rr-card-footer">
          <span className="rr-card-author">por {avaliacao.autorNome}</span>
          <button
            type="button"
            className="rr-like-btn"
            onClick={handleCurtirClick}
            aria-label={`Curtir avaliação (${avaliacao.curtidas})`}
          >
            ♥ {avaliacao.curtidas}
          </button>
        </div>
      </div>
    </article>
  );
}
