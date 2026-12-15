import { useState } from 'react';
import { AuthLayout } from '../../components/AuthLayout/AuthLayout';
import { useAuth } from '../../context/AuthContext';
import { useUi } from '../../context/UiContext';
import { CONTA_DEMO } from '../../data/exemplo';
import { useConexao } from '../../hooks/useConexao';
import { CampoSenha } from './CampoSenha';
import styles from './Auth.module.css';

/** A5 · Entrar (tela cheia). */
export function LoginPage({ navegar }) {
  const { entrar } = useAuth();
  const { avisar } = useUi();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !senha) {
      setErro('Preencha o e-mail e a senha.');
      return;
    }
    setEnviando(true);
    setErro('');
    try {
      await entrar(email.trim(), senha);
      navegar('inicio');
    } catch (err) {
      setErro(err.status === 401 || err.status === 400 ? 'E-mail ou senha incorretos.' : err.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <AuthLayout onLogo={() => navegar('inicio')}>
      <h1 className={styles.titulo}>Entrar</h1>
      <p className={styles.subtitulo}>Que bom te ver de novo.</p>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        {erro && (
          <div className={styles.alerta} role="alert">
            {erro}
          </div>
        )}

        <div className={styles.campo}>
          <label htmlFor="login-email">E-mail</label>
          <input
            id="login-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            autoFocus
          />
        </div>

        <CampoSenha id="login-senha" valor={senha} onChange={setSenha} />

        <div className={styles.linhaEntre}>
          <label className={styles.checkbox}>
            <input type="checkbox" defaultChecked /> Manter conectado
          </label>
          <button
            type="button"
            className={styles.linkVerde}
            onClick={() => avisar('A recuperação de senha chega na próxima etapa.')}
          >
            Esqueci minha senha
          </button>
        </div>

        <button type="submit" className={`btn btn-primary ${styles.botaoLargo}`} disabled={enviando}>
          {enviando ? 'Entrando...' : 'Entrar'}
        </button>
      </form>

      <p className={styles.rodape}>
        Ainda não tem conta?{' '}
        <button type="button" className={styles.linkVerde} onClick={() => navegar('cadastro')}>
          Criar conta
        </button>
      </p>

      <DicaDemo />
    </AuthLayout>
  );
}

/** Aparece quando o back-end está desligado, para dar para testar o login. */
export function DicaDemo() {
  // Some sozinha quando o servidor volta
  const { semServidor } = useConexao();
  if (!semServidor) return null;
  return (
    <p className={styles.demo}>
      Servidor desligado: usando dados de exemplo. Conta de teste: <strong>{CONTA_DEMO.email}</strong> /{' '}
      <strong>{CONTA_DEMO.senha}</strong>
    </p>
  );
}
