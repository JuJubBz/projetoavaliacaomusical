import { Check, CircleAlert } from 'lucide-react';
import styles from './Toast.module.css';

/** F2 · Aviso escuro na parte de baixo da tela, por 4 segundos. */
export function Toast({ texto, tipo = 'sucesso', acao, saindo = false, onFechar }) {
  return (
    <div className={`${styles.toast} ${saindo ? styles.saindo : ''}`} role="status" aria-live="polite">
      {tipo === 'erro' ? (
        <CircleAlert size={18} className={styles.iconeErro} aria-hidden="true" />
      ) : (
        <Check size={18} className={styles.iconeSucesso} aria-hidden="true" />
      )}
      <span>{texto}</span>
      {acao && (
        <button
          type="button"
          className={styles.acao}
          onClick={() => {
            acao.onClick();
            onFechar();
          }}
        >
          {acao.texto}
        </button>
      )}
    </div>
  );
}
