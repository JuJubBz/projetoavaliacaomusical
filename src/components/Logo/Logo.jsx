import styles from './Logo.module.css';

/** Marca do RiffReview: quadrado verde arredondado + nome em Space Grotesk. */
export function Logo({ onClick, claro = false, pequeno = false }) {
  const classes = `${styles.logo} ${claro ? styles.claro : ''} ${pequeno ? styles.pequeno : ''}`;
  const conteudo = (
    <>
      <span className={styles.marca} aria-hidden="true" />
      RiffReview
    </>
  );

  if (!onClick) return <span className={classes}>{conteudo}</span>;

  return (
    <button type="button" className={classes} onClick={onClick} aria-label="RiffReview, ir para o Início">
      {conteudo}
    </button>
  );
}
