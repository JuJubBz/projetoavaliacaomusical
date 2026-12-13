import { useState } from 'react';
import { AuthLayout } from '../../components/AuthLayout/AuthLayout';
import { useAuth } from '../../context/AuthContext';
import { sugerirUsername, useSocial } from '../../context/SocialContext';
import { CampoSenha } from './CampoSenha';
import styles from './Auth.module.css';

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validar({ nome, email, senha, aceitou }) {
  const erros = {};
  if (nome.trim().length < 2) erros.nome = 'Digite seu nome.';
  if (!EMAIL_VALIDO.test(email.trim())) erros.email = 'Digite um e-mail válido.';
  if (senha.length < 8) erros.senha = 'A senha precisa ter pelo menos 8 caracteres.';
  if (!aceitou) erros.aceitou = 'Aceite os termos para continuar.';
  return erros;
}

/** A1 · Criar conta. Depois do cadastro, a pessoa segue para o onboarding (A2). */
export function CadastroPage({ navegar }) {
  const { cadastrar } = useAuth();
  const { salvarPerfil } = useSocial();
  const [form, setForm] = useState({ nome: '', email: '', senha: '', aceitou: false });
  const [erros, setErros] = useState({});
  const [tentou, setTentou] = useState(false);
  const [erroGeral, setErroGeral] = useState('');
  const [enviando, setEnviando] = useState(false);

  const mudar = (campo, valor) => {
    const novo = { ...form, [campo]: valor };
    setForm(novo);
    // Depois da primeira tentativa, revalida enquanto a pessoa corrige
    if (tentou) setErros(validar(novo));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTentou(true);
    const encontrados = validar(form);
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    setEnviando(true);
    setErroGeral('');
    try {
      const novo = await cadastrar({
        nome: form.nome.trim(),
        email: form.email.trim(),
        senha: form.senha,
        aceitarTermos: true,
      });
      salvarPerfil({ username: sugerirUsername(form.nome), onboardingConcluido: false }, novo);
      navegar('onboarding');
    } catch (err) {
      if (err.status === 409) setErros({ email: 'Este e-mail já tem conta. Que tal entrar?' });
      else setErroGeral(err.message || 'Não deu para criar a conta agora. Tente de novo.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <AuthLayout onLogo={() => navegar('inicio')} frase="Conte o que você achou do último disco que ouviu.">
      <h1 className={styles.titulo}>Criar conta</h1>
      <p className={styles.subtitulo}>Leva menos de um minuto.</p>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        {erroGeral && (
          <div className={styles.alerta} role="alert">
            {erroGeral}
          </div>
        )}

        <div className={`${styles.campo} ${erros.nome ? styles.campoErro : ''}`}>
          <label htmlFor="cad-nome">Nome</label>
          <input
            id="cad-nome"
            value={form.nome}
            onChange={(e) => mudar('nome', e.target.value)}
            autoComplete="name"
            aria-invalid={Boolean(erros.nome)}
            autoFocus
          />
          {erros.nome && <span className={styles.erro}>{erros.nome}</span>}
        </div>

        <div className={`${styles.campo} ${erros.email ? styles.campoErro : ''}`}>
          <label htmlFor="cad-email">E-mail</label>
          <input
            id="cad-email"
            type="email"
            value={form.email}
            onChange={(e) => mudar('email', e.target.value)}
            autoComplete="email"
            aria-invalid={Boolean(erros.email)}
          />
          {erros.email && <span className={styles.erro}>{erros.email}</span>}
        </div>

        <CampoSenha
          id="cad-senha"
          valor={form.senha}
          onChange={(v) => mudar('senha', v)}
          erro={erros.senha}
          ajuda="Pelo menos 8 caracteres."
          autoComplete="new-password"
        />

        <div className={styles.campo}>
          <label className={styles.checkbox}>
            <input
              type="checkbox"
              checked={form.aceitou}
              onChange={(e) => mudar('aceitou', e.target.checked)}
              aria-invalid={Boolean(erros.aceitou)}
            />
            <span>
              {/* Abre em outra aba para não perder o que já foi digitado */}
              Li e aceito os{' '}
              <a href="?pagina=termos" target="_blank" rel="noopener noreferrer" className={styles.linkVerde}>
                Termos de uso
              </a>{' '}
              e a{' '}
              <a href="?pagina=termos&secao=privacidade" target="_blank" rel="noopener noreferrer" className={styles.linkVerde}>
                Política de privacidade
              </a>
              .
            </span>
          </label>
          {erros.aceitou && <span className={styles.erro}>{erros.aceitou}</span>}
        </div>

        <button type="submit" className={`btn btn-primary ${styles.botaoLargo}`} disabled={enviando}>
          {enviando ? 'Criando conta...' : 'Criar conta'}
        </button>
      </form>

      <p className={styles.rodape}>
        Já tem conta?{' '}
        <button type="button" className={styles.linkVerde} onClick={() => navegar('entrar')}>
          Entrar
        </button>
      </p>
    </AuthLayout>
  );
}
