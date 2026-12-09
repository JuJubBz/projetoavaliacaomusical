import './MasonryGrid.css';

/**
 * Grade no estilo Pinterest (alturas variadas).
 * Conforme o README: 2 colunas no celular e até 5 colunas no computador.
 */
export function MasonryGrid({ children }) {
  return <div className="rr-masonry">{children}</div>;
}
