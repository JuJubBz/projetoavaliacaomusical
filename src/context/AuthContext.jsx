import { createContext, useContext, useState } from 'react';
import { api } from '../services/api';

/**
 * Contexto de Autenticação do RiffReview.
 *
 * Regra do PDF ("Login só na hora certa"):
 * - Visitante navega, pesquisa, abre cards e ouve trechos livremente.
 * - Quando tenta gravar algo (avaliar, curtir ou votar), chamamos requireAuth(acao).
 * - Se não estiver logado, abre o Popup de Login e guarda a ação pendente para
 *   executá-la automaticamente logo após o login/cadastro!
 */
const AuthContext = createContext(null);

const STORAGE_KEY = 'riffreview_usuario';

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => {
    try {
      const salvo = localStorage.getItem(STORAGE_KEY);
      return salvo ? JSON.parse(salvo) : null;
    } catch {
      return null;
    }
  });

  const [loginModalAberto, setLoginModalAberto] = useState(false);
  const [acaoPendente, setAcaoPendente] = useState(null);

  const salvarSessao = (dadosUsuario) => {
    setUsuario(dadosUsuario);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dadosUsuario));
  };

  const sair = () => {
    setUsuario(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  const abrirLogin = (callbackPosLogin = null) => {
    setAcaoPendente(() => callbackPosLogin);
    setLoginModalAberto(true);
  };

  const fecharLogin = () => {
    setLoginModalAberto(false);
    setAcaoPendente(null);
  };

  /**
   * Garante que o usuário está logado antes de executar uma ação de escrita.
   * Se já estiver logado, executa na hora; senão, abre o popup de login.
   */
  const exigirLogin = (callback) => {
    if (usuario) {
      callback(usuario);
      return true;
    }
    abrirLogin(callback);
    return false;
  };

  const entrarComEmail = async (email) => {
    const user = await api.loginPorEmail(email);
    salvarSessao(user);
    setLoginModalAberto(false);
    if (acaoPendente) {
      const fn = acaoPendente;
      setAcaoPendente(null);
      fn(user);
    }
    return user;
  };

  const cadastrar = async (payload) => {
    const user = await api.cadastrarUsuario(payload);
    salvarSessao(user);
    setLoginModalAberto(false);
    if (acaoPendente) {
      const fn = acaoPendente;
      setAcaoPendente(null);
      fn(user);
    }
    return user;
  };

  const atualizarSessao = (dadosAtualizados) => {
    salvarSessao(dadosAtualizados);
  };

  return (
    <AuthContext.Provider
      value={{
        usuario,
        estaLogado: Boolean(usuario),
        loginModalAberto,
        abrirLogin,
        fecharLogin,
        exigirLogin,
        entrarComEmail,
        cadastrar,
        atualizarSessao,
        sair,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider');
  }
  return ctx;
}
