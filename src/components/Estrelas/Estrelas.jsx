import { Star } from 'lucide-react';
import styles from './Estrelas.module.css';

/** Nota de 1 a 5 em estrelas verdes (cheias e vazias). */
export function Estrelas({ nota = 0, tamanho = 12 }) {
  return (
    <span className={styles.estrelas} role="img" aria-label={`Nota ${nota} de 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={tamanho}
          strokeWidth={1.6}
          className={n <= nota ? styles.cheia : styles.vazia}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}
