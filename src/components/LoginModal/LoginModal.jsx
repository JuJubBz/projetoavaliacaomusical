import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { CampoSenha } from '../../pages/Auth/CampoSenha';
import { DicaDemo } from '../../pages/Auth/LoginPage';
import auth from '../../pages/Auth/Auth.module.css';
import { Logo } from '../Logo/Logo';
import styles from './LoginModal.module.css';
import { usePresenca } from '../../hooks/usePresenca';

/**
 * A6 · Popup de login. Abre quando o visitante tenta fazer algo que exige conta.
 * O título muda conforme a ação: "Entre para seguir Pitty", "Entre para avaliar"...
 * Depois de entrar, a ação pendente é concluída pelo AuthContext.
 */
export function LoginModal({ onCriarConta, onEsqueciSenha }) {
  const { modalLoginAberto, fecharLogin, entrar, motivoLogin } = useAuth();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  // Fica na tela mais um instante depois de fechar, para sair com animação
  const naTela = usePresenca(modalLoginAberto);

  useEffect(() => {
    if (!modalLoginAberto) return undefined;
    const esc = (e) => e.key === 'Escape' && fecharLogin();
    document.addEventListener('keydown', esc);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', esc);
      document.body.style.overflow = '';
    };
  }, [modalLoginAberto, fecharLogin]);

  if (!naTela.valor) return null;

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
      setEmail('');
      setSenha('');
    } catch (err) {
      setErro(err.status === 401 || err.status === 400 ? 'E-mail ou senha incorretos.' : err.message);
    } finally {
      setEnviando(false);
    }
  };

  const titulo = motivoLogin ? `Entre para ${motivoLogin}` : 'Entre no RiffReview';

  return (
    <div className={`${styles.fundo} ${naTela.saindo ? styles.saindo : ''}`} onMouseDown={(e) => e.target === e.currentTarget && fecharLogin()}>
      <div className={styles.janela} role="dialog" aria-modal="true" aria-labelledby="login-modal-titulo">
        <button type="button" className={styles.fechar} onClick={fecharLogin} aria-label="Fechar">
          <X size={20} />
        </button>

        <Logo pequeno />
        <h2 id="login-modal-titulo" className={styles.titulo}>
          {titulo}
        </h2>
        <p className={styles.subtitulo}>Leva menos de um minuto e você não perde o que estava fazendo.</p>

        <form className={auth.form} onSubmit={handleSubmit} noValidate>
          {erro && (
            <div className={auth.alerta} role="alert">
              {erro}
            </div>
          )}
          <div className={auth.campo}>
            <label htmlFor="modal-email">E-mail</label>
            <input
              id="modal-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              autoFocus
            />
          </div>
          <CampoSenha id="modal-senha" valor={senha} onChange={setSenha} />
          {onEsqueciSenha && (
            <button
              type="button"
              className={`${auth.linkVerde} ${styles.esqueci}`}
              onClick={() => {
                fecharLogin();
                onEsqueciSenha();
              }}
            >
              Esqueceu sua senha?
            </button>
          )}
          <button type="submit" className={`btn btn-primary ${auth.botaoLargo}`} disabled={enviando}>
            {enviando ? 'Entrando...' : 'Entrar'}
          </button>
        </form>

        <p className={auth.rodape}>
          Ainda não tem conta?{' '}
          <button
            type="button"
            className={auth.linkVerde}
            onClick={() => {
              fecharLogin();
              onCriarConta?.();
            }}
          >
            Criar conta
          </button>
        </p>
        <DicaDemo />
      </div>
    </div>
  );
}
