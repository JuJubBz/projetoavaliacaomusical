import { useState } from 'react';
import { AuthLayout } from '../../components/AuthLayout/AuthLayout';
import { useAuth } from '../../context/AuthContext';
import { sugerirUsername, useSocial } from '../../context/SocialContext';
import * as dados from '../../services/dados';
import { CampoSenha } from './CampoSenha';
import { VerificacaoCodigo } from './VerificacaoCodigo';
import styles from './Auth.module.css';

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validar({ nome, email, senha, aceitou }) {
  const erros = {};
  if (nome.trim().length < 2) erros.nome = 'Digite seu nome.';
  if (!EMAIL_VALIDO.test(email.trim())) erros.email = 'Digite um e-mail válido.';
  if (senha.length < 8) erros.senha = 'A senha precisa ter pelo menos 8 caracteres.';
  // Mesma regra do servidor (RNF08): avisa antes de mandar o código
  else if (!/[a-zA-Z\u00C0-\u00FF]/.test(senha) || !/\d/.test(senha)) erros.senha = 'Use pelo menos uma letra e um número.';
  if (!aceitou) erros.aceitou = 'Aceite os termos para continuar.';
  return erros;
}

/**
 * A1 · Criar conta. Primeiro os dados; depois o código de 4 números que chega no e-mail.
 * A conta só é criada com o código certo, e então a pessoa segue para o onboarding (A2).
 * Sem servidor não dá para mandar e-mail: a conta é criada só neste navegador, como antes.
 */
export function CadastroPage({ navegar }) {
  const { cadastrar } = useAuth();
  const { salvarPerfil } = useSocial();
  const [form, setForm] = useState({ nome: '', email: '', senha: '', aceitou: false });
  const [erros, setErros] = useState({});
  const [tentou, setTentou] = useState(false);
  const [erroGeral, setErroGeral] = useState('');
  const [enviando, setEnviando] = useState(false);
  // null = preenchendo os dados; { reenvioEmSegundos, aviso, erro } = esperando o código
  const [verificacao, setVerificacao] = useState(null);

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
      const envio = await dados.enviarCodigoCadastro(form.email);
      if (envio?.semServidor) {
        await concluir();
        return;
      }
      setVerificacao({ reenvioEmSegundos: envio.reenvioEmSegundos ?? 60, aviso: envio.mensagem });
    } catch (err) {
      if (err.status === 409) setErros({ email: 'Este e-mail já tem conta. Que tal entrar?' });
      // Um código foi enviado há pouco: segue para a tela dele com o aviso do servidor
      else if (err.status === 429) setVerificacao({ reenvioEmSegundos: 60, erro: err.message });
      else setErroGeral(err.message || 'Não deu para enviar o código agora. Tente de novo.');
    } finally {
      setEnviando(false);
    }
  };

  /** Cria a conta (com o código, quando há servidor) e leva ao onboarding. */
  const concluir = async (codigoVerificacao) => {
    const novo = await cadastrar({
      nome: form.nome.trim(),
      email: form.email.trim(),
      senha: form.senha,
      aceitarTermos: true,
      codigoVerificacao,
    });
    salvarPerfil({ username: sugerirUsername(form.nome), onboardingConcluido: false }, novo);
    navegar('onboarding');
  };

  const confirmarCodigo = async (codigo) => {
    try {
      await concluir(codigo);
    } catch (err) {
      // E-mail ocupado no meio do caminho ou regra do cadastro: volta para os dados com o aviso
      if (err.status === 409) {
        setVerificacao(null);
        setErros({ email: 'Este e-mail já tem conta. Que tal entrar?' });
        return;
      }
      throw err;
    }
  };

  if (verificacao) {
    return (
      <AuthLayout onLogo={() => navegar('inicio')} frase="Conte o que você achou do último disco que ouviu.">
        <VerificacaoCodigo
          titulo="Confirme seu e-mail"
          descricao="Digite o código de 4 números que enviamos para"
          email={form.email.trim().toLowerCase()}
          rotuloBotao="Confirmar e criar conta"
          reenvioInicial={verificacao.reenvioEmSegundos}
          avisoInicial={verificacao.aviso ? 'Código enviado. Confira sua caixa de entrada.' : ''}
          erroInicial={verificacao.erro || ''}
          onConfirmar={confirmarCodigo}
          onReenviar={() => dados.enviarCodigoCadastro(form.email)}
          onVoltar={() => setVerificacao(null)}
          rotuloVoltar="Corrigir meus dados"
        />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout onLogo={() => navegar('inicio')} frase="Conte o que você achou do último disco que ouviu.">
      <h1 className={styles.titulo}>Criar conta</h1>
      <p className={styles.subtitulo}>Leva menos de um minuto. Vamos mandar um código para confirmar seu e-mail.</p>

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
          ajuda="Pelo menos 8 caracteres, com letras e números."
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
          {enviando ? 'Enviando código...' : 'Continuar'}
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
