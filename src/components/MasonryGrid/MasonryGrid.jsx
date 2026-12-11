import './MasonryGrid.css';

/**
 * Grade no estilo Pinterest (alturas variadas): 2 colunas no celular e até 5 no computador.
 * colunasMax={4} limita a 4 colunas (usado em "Mais avaliações" dentro do card aberto).
 */
export function MasonryGrid({ children, colunasMax = 5 }) {
  return <div className={`rr-masonry ${colunasMax === 4 ? 'rr-masonry--4' : ''}`}>{children}</div>;
}
