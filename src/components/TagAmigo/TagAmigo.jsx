import styles from './TagAmigo.module.css';

/** 5.4 · Pílula "Amigo": aparece quando o autor e o usuário logado se seguem. */
export function TagAmigo() {
  return <span className={styles.tag}>Amigo</span>;
}

/** Variante preta, usada nos comentários para marcar quem escreveu a avaliação. */
export function TagAutor() {
  return <span className={`${styles.tag} ${styles.autor}`}>Autor</span>;
}
