import { useAuth } from '../../context/AuthContext';
import './BottomNav.css';

/**
 * Barra de navegação inferior exclusiva para celular (Mobile First).
 * No desktop (>= 768px) ela é ocultada via CSS pois o Header assume a navegação.
 */
export function BottomNav({ rotaAtual, navegar }) {
  const { usuario, exigirLogin } = useAuth();

  const handlePerfil = () => {
    exigirLogin((user) => navegar('perfil', { userId: user.id }));
  };

  const handleAvaliar = () => {
    exigirLogin(() => navegar('criar'));
  };

  return (
    <nav className="rr-bottom-nav" aria-label="Navegação inferior">
      <button
        type="button"
        className={`rr-bottom-item ${rotaAtual === 'inicio' ? 'active' : ''}`}
        onClick={() => navegar('inicio')}
      >
        <span aria-hidden="true">🏠</span>
        <span>Início</span>
      </button>

      <button
        type="button"
        className={`rr-bottom-item ${rotaAtual === 'explorar' ? 'active' : ''}`}
        onClick={() => navegar('explorar')}
      >
        <span aria-hidden="true">🧭</span>
        <span>Explorar</span>
      </button>

      <button
        type="button"
        className={`rr-bottom-item ${rotaAtual === 'criar' ? 'active' : ''}`}
        onClick={handleAvaliar}
      >
        <span aria-hidden="true">➕</span>
        <span>Avaliar</span>
      </button>

      <button
        type="button"
        className={`rr-bottom-item ${rotaAtual === 'perfil' && usuario ? 'active' : ''}`}
        onClick={handlePerfil}
      >
        <span aria-hidden="true">👤</span>
        <span>Perfil</span>
      </button>
    </nav>
  );
}
