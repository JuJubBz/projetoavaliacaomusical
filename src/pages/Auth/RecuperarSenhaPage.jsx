import { CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { AuthLayout } from '../../components/AuthLayout/AuthLayout';
import * as dados from '../../services/dados';
import { CampoSenha } from './CampoSenha';
import { VerificacaoCodigo } from './VerificacaoCodigo';
import styles from './Auth.module.css';

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validarSenha(senha, confirmacao) {
  const erros = {};
  if (senha.length < 8) erros.senha = 'A senha precisa ter pelo menos 8 caracteres.';
  else if (!/[a-zA-ZÀ-ÿ]/.test(senha) || !/\d/.test(senha)) erros.senha = 'Use pelo menos uma letra e um número.';
  if (!confirmacao) erros.confirmacao = 'Digite a senha de novo.';
  else if (confirmacao !== senha) erros.confirmacao = 'As senhas não são iguais.';
  return erros;
}

/**
 * A7 · Esqueci minha senha, em quatro passos:
 * e-mail → código de 4 números → nova senha → pronto.
 * O código certo vira um token de uso único (15 minutos) que libera a troca da senha.
 * A resposta do primeiro passo é a mesma para qualquer e-mail, com ou sem conta.
 */
export function RecuperarSenhaPage({ navegar }) {
  const [etapa, setEtapa] = useState('email');
  const [email, setEmail] = useState('');
  const [erroEmail, setErroEmail] = useState('');
  const [erroGeral, setErroGeral] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [reenvio, setReenvio] = useState(60);
  const [token, setToken] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [errosSenha, setErrosSenha] = useState({});
  const [tentouSenha, setTentouSenha] = useState(false);

  const enviarCodigo = async (e) => {
    e.preventDefault();
    if (!EMAIL_VALIDO.test(email.trim())) {
      setErroEmail('Digite um e-mail válido.');
      return;
    }
    setErroEmail('');
    setErroGeral('');
    setEnviando(true);
    try {
      const resposta = await dados.solicitarCodigoSenha(email);
      setReenvio(resposta?.reenvioEmSegundos ?? 60);
      setEtapa('codigo');
    } catch (err) {
      setErroGeral(err.message || 'Não deu para enviar o código agora. Tente de novo.');
    } finally {
      setEnviando(false);
    }
  };

  const confirmarCodigo = async (codigo) => {
    const resposta = await dados.verificarCodigoSenha(email, codigo);
    setToken(resposta.tokenRedefinicao);
    setEtapa('senha');
  };

  const salvarSenha = async (e) => {
    e.preventDefault();
    setTentouSenha(true);
    const encontrados = validarSenha(senha, confirmacao);
    setErrosSenha(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    setEnviando(true);
    setErroGeral('');
    try {
      await dados.redefinirSenha(email, token, senha);
      setToken('');
      setSenha('');
      setConfirmacao('');
      setEtapa('pronto');
    } catch (err) {
      setErroGeral(err.message || 'Não deu para salvar a nova senha. Tente de novo.');
    } finally {
      setEnviando(false);
    }
  };

  const recomecar = () => {
    setToken('');
    setErroGeral('');
    setEtapa('email');
  };

  const conteudo = () => {
    if (etapa === 'codigo') {
      return (
        <VerificacaoCodigo
          titulo="Digite o código"
          descricao="Se houver uma conta com este e-mail, enviamos um código de 4 números para"
          email={email.trim().toLowerCase()}
          rotuloBotao="Confirmar código"
          reenvioInicial={reenvio}
          onConfirmar={confirmarCodigo}
          onReenviar={() => dados.solicitarCodigoSenha(email)}
          onVoltar={recomecar}
        />
      );
    }

    if (etapa === 'senha') {
      const mudarSenha = (valor) => {
        setSenha(valor);
        if (tentouSenha) setErrosSenha(validarSenha(valor, confirmacao));
      };
      const mudarConfirmacao = (valor) => {
        setConfirmacao(valor);
        if (tentouSenha) setErrosSenha(validarSenha(senha, valor));
      };
      const tokenVencido = /não vale mais|prazo/i.test(erroGeral);
      return (
        <>
          <h1 className={styles.titulo}>Crie uma nova senha</h1>
          <p className={styles.subtitulo}>Código confirmado. Escolha a senha que você vai usar para entrar.</p>
          <form className={styles.form} onSubmit={salvarSenha} noValidate>
            {erroGeral && (
              <div className={styles.alerta} role="alert">
                {erroGeral}{' '}
                {tokenVencido && (
                  <button type="button" className={styles.linkVerde} onClick={recomecar}>
                    Pedir novo código
                  </button>
                )}
              </div>
            )}
            <CampoSenha
              id="nova-senha"
              rotulo="Nova senha"
              valor={senha}
              onChange={mudarSenha}
              erro={errosSenha.senha}
              ajuda="Pelo menos 8 caracteres, com letras e números."
              autoComplete="new-password"
            />
            <CampoSenha
              id="nova-senha-confirmacao"
              rotulo="Confirme a nova senha"
              valor={confirmacao}
              onChange={mudarConfirmacao}
              erro={errosSenha.confirmacao}
              autoComplete="new-password"
            />
            <button type="submit" className={`btn btn-primary ${styles.botaoLargo}`} disabled={enviando}>
              {enviando ? 'Salvando...' : 'Salvar nova senha'}
            </button>
          </form>
        </>
      );
    }

    if (etapa === 'pronto') {
      return (
        <div className={styles.pronto} role="status">
          <span className={styles.prontoIcone}>
            <CheckCircle2 size={30} />
          </span>
          <h1 className={styles.titulo}>Senha redefinida</h1>
          <p className={styles.subtitulo}>Pronto. Agora é só entrar com o seu e-mail e a nova senha.</p>
          <button type="button" className={`btn btn-primary ${styles.botaoLargo}`} onClick={() => navegar('entrar')}>
            Ir para o login
          </button>
        </div>
      );
    }

    return (
      <>
        <h1 className={styles.titulo}>Esqueceu sua senha?</h1>
        <p className={styles.subtitulo}>Informe o e-mail da sua conta. Vamos mandar um código para criar uma nova senha.</p>
        <form className={styles.form} onSubmit={enviarCodigo} noValidate>
          {erroGeral && (
            <div className={styles.alerta} role="alert">
              {erroGeral}
            </div>
          )}
          <div className={`${styles.campo} ${erroEmail ? styles.campoErro : ''}`}>
            <label htmlFor="recuperar-email">E-mail</label>
            <input
              id="recuperar-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              aria-invalid={Boolean(erroEmail)}
              autoFocus
            />
            {erroEmail && <span className={styles.erro}>{erroEmail}</span>}
          </div>
          <button type="submit" className={`btn btn-primary ${styles.botaoLargo}`} disabled={enviando}>
            {enviando ? 'Enviando...' : 'Enviar código'}
          </button>
        </form>
      </>
    );
  };

  return (
    <AuthLayout onLogo={() => navegar('inicio')}>
      {conteudo()}
      {etapa !== 'pronto' && (
        <p className={styles.rodape}>
          Lembrou a senha?{' '}
          <button type="button" className={styles.linkVerde} onClick={() => navegar('entrar')}>
            Entrar
          </button>
        </p>
      )}
    </AuthLayout>
  );
}
