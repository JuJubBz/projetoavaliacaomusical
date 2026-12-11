import { useState } from 'react';
import { seloDoTipo } from '../../utils/formatar';
import styles from './Capa.module.css';

/**
 * Capa da obra. Usa a imagem quando existe; senão desenha o disco colorido do Figma.
 * Com `tipo`, mostra o selo branco (ÁLBUM, MÚSICA, ARTISTA) no canto superior esquerdo.
 */
export function Capa({ url, cor = '#2e4a3b', tipo, alt = '', redonda = false, className = '' }) {
  const [falhou, setFalhou] = useState(false);
  const classes = `${styles.capa} ${redonda ? styles.redonda : ''} ${className}`;

  return (
    <div className={classes} style={{ backgroundColor: cor }}>
      {url && !falhou ? (
        <img src={url} alt={alt} loading="lazy" className={styles.imagem} onError={() => setFalhou(true)} />
      ) : (
        <span className={styles.disco} aria-hidden="true">
          <span className={styles.selo} />
        </span>
      )}
      {tipo && <span className={styles.tipo}>{seloDoTipo(tipo)}</span>}
    </div>
  );
}
