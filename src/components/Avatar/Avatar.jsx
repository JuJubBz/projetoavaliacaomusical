import { iniciais } from '../../utils/formatar';
import styles from './Avatar.module.css';

/**
 * Avatar redondo. Mostra a foto, se houver; senão um círculo colorido
 * (com as iniciais quando o tamanho permite, como no onboarding).
 */
export function Avatar({ nome = '', foto = null, cor = '#14532d', tamanho = 28, comIniciais = false }) {
  const estilo = { width: tamanho, height: tamanho, backgroundColor: cor, fontSize: tamanho * 0.36 };

  if (foto) {
    return <img src={foto} alt="" className={styles.avatar} style={estilo} />;
  }

  return (
    <span className={styles.avatar} style={estilo} aria-hidden="true">
      {comIniciais ? iniciais(nome) : null}
    </span>
  );
}
