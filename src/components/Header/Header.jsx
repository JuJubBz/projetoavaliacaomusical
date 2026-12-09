import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import './Header.css';

/**
 * Barra superior do RiffReview (Mobile First).
 * Contém: Logo, barra de Busca global, links de navegação (no desktop)
 * e botão contextual ("Criar conta" para visitante ou "Avaliar" para usuário logado).
 */
export function Header({ rotaAtual, navegar, onBuscar }) {
  const { usuario, estaLogado, abrirLogin, exigirLogin } = useAuth();
  const [termo, setTermo] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    onBuscar(termo);
  };

  const handleAvaliarClick = () => {
    exigirLogin(() => navegar('criar'));
  };

  return (
    <header className="rr-header">
      <div className="rr-header-inner">
        <button
          type="button"
          className="rr-logo"
          onClick={() => navegar('inicio')}
          aria-label="Ir para o Início do RiffReview"
        >
          <span className="rr-logo-dot" aria-hidden="true" />
          RiffReview
        </button>

        {/* Navegação principal visível no desktop (no celular fica na BottomNav) */}
        <nav className="rr-desktop-nav" aria-label="Navegação principal">
          <button
            type="button"
            className={`rr-nav-link ${rotaAtual === 'inicio' ? 'active' : ''}`}
            onClick={() => navegar('inicio')}
          >
            Início
          </button>
          <button
            type="button"
            className={`rr-nav-link ${rotaAtual === 'explorar' ? 'active' : ''}`}
            onClick={() => navegar('explorar')}
          >
            Explorar
          </button>
        </nav>

        {/* Barra de Busca (leva para a tela de Busca) */}
        <form className="rr-search-form" onSubmit={handleSubmit} role="search">
          <input
            type="search"
            className="rr-search-input"
            placeholder="Buscar artistas, álbuns, músicas ou perfis..."
            value={termo}
            onChange={(e) => setTermo(e.target.value)}
            aria-label="Buscar no RiffReview"
          />
        </form>

        {/* Ação direita: muda conforme visitante vs logado */}
        <div className="rr-header-actions">
          {estaLogado ? (
            <>
              <button type="button" className="btn btn-primary rr-btn-sm" onClick={handleAvaliarClick}>
                + Avaliar
              </button>
              <button
                type="button"
                className="rr-avatar-btn"
                onClick={() => navegar('perfil', { userId: usuario.id })}
                title={`Perfil de ${usuario.nome}`}
              >
                {usuario.nome?.charAt(0).toUpperCase() || 'U'}
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-primary rr-btn-sm"
              onClick={() => abrirLogin()}
            >
              Entrar
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
