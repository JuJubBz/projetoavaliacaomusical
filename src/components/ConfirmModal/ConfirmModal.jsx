import { useEffect } from 'react';
import styles from './ConfirmModal.module.css';

/**
 * F1 · Modal de confirmação para ações sem volta (excluir, descartar, deixar de seguir).
 * Botão de ação vermelho quando apaga algo (perigo) e verde nos outros casos.
 */
export function ConfirmModal({ titulo, texto, textoAcao = 'Confirmar', perigo = false, saindo = false, onConfirmar, onCancelar }) {
  useEffect(() => {
    if (saindo) return undefined;
    const aoTeclar = (e) => e.key === 'Escape' && onCancelar();
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [onCancelar, saindo]);

  return (
    <div className={`${styles.fundo} ${saindo ? styles.saindo : ''}`} onClick={onCancelar}>
      <div
        className={styles.janela}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-titulo"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="confirm-titulo" className={styles.titulo}>
          {titulo}
        </h2>
        {texto && <p className={styles.texto}>{texto}</p>}
        <div className={styles.botoes}>
          <button type="button" className="btn btn-outline" onClick={onCancelar}>
            Cancelar
          </button>
          <button
            type="button"
            className={`btn ${perigo ? styles.perigo : 'btn-primary'}`}
            onClick={onConfirmar}
            autoFocus
          >
            {textoAcao}
          </button>
        </div>
      </div>
    </div>
  );
}
