import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import styles from './Auth.module.css';

/** Campo de senha com o botão de olho para mostrar ou esconder. */
export function CampoSenha({ id, rotulo = 'Senha', valor, onChange, erro, ajuda, autoComplete = 'current-password' }) {
  const [visivel, setVisivel] = useState(false);

  return (
    <div className={`${styles.campo} ${erro ? styles.campoErro : ''}`}>
      <label htmlFor={id}>{rotulo}</label>
      <div className={styles.entrada}>
        <input
          id={id}
          type={visivel ? 'text' : 'password'}
          value={valor}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          aria-invalid={Boolean(erro)}
          aria-describedby={erro || ajuda ? `${id}-ajuda` : undefined}
        />
        <button
          type="button"
          className={styles.olho}
          onClick={() => setVisivel((v) => !v)}
          aria-label={visivel ? 'Esconder senha' : 'Mostrar senha'}
        >
          {visivel ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      </div>
      {(erro || ajuda) && (
        <span id={`${id}-ajuda`} className={erro ? styles.erro : styles.ajuda}>
          {erro || ajuda}
        </span>
      )}
    </div>
  );
}
