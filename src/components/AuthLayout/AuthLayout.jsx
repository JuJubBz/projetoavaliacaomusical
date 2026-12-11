import { Logo } from '../Logo/Logo';
import styles from './AuthLayout.module.css';

/** Três cards inclinados que decoram o painel verde (cores do Figma). */
const CARDS_DECORATIVOS = [
  { cor: '#8b3a12', titulo: 'Da Lama ao Caos', giro: -8 },
  { cor: '#2e4a3b', titulo: 'Clube da Esquina', giro: 4 },
  { cor: '#9a7a12', titulo: 'Acabou Chorare', giro: -3 },
];

/**
 * Layout das telas de conta (A1 a A9): no computador, painel verde à esquerda (40%)
 * e formulário à direita (60%, até 400 px). No celular, só o formulário, com a logo no topo.
 */
export function AuthLayout({ children, frase = 'Avaliações de música escritas por quem ouve.', onLogo }) {
  return (
    <div className={styles.tela}>
      <aside className={styles.painel} aria-hidden="true">
        <Logo claro />
        <div className={styles.cards}>
          {CARDS_DECORATIVOS.map((c) => (
            <div key={c.titulo} className={styles.cardMini} style={{ transform: `rotate(${c.giro}deg)` }}>
              <div className={styles.cardCapa} style={{ backgroundColor: c.cor }}>
                <span className={styles.disco} />
              </div>
              <span className={styles.cardTitulo}>{c.titulo}</span>
              <span className={styles.cardEstrelas}>★★★★★</span>
            </div>
          ))}
        </div>
        <p className={styles.frase}>{frase}</p>
      </aside>

      <main className={styles.lado}>
        <div className={styles.logoCelular}>
          <Logo onClick={onLogo} pequeno />
        </div>
        <div className={styles.conteudo}>{children}</div>
      </main>
    </div>
  );
}
