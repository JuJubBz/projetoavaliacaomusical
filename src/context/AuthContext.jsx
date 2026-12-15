import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { EVENTO_SESSAO_EXPIRADA, definirToken } from '../services/api';
import * as dados from '../services/dados';
import { useConexao } from '../hooks/useConexao';

const STORAGE_KEY = 'riffreview_usuario';
const AuthContext = createContext(null);

/**
 * Sessão do usuário (visitante x logado) e o popup de login (A6).
 * Quando o visitante tenta gravar algo, exigirLogin() abre o popup com um título
 * que muda conforme a ação ("Entre para seguir Pitty") e, depois do login,
 * conclui a ação que estava pendente.
 */
export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => {
    try {
      const salvo = localStorage.getItem(STORAGE_KEY);
      return salvo ? JSON.parse(salvo) : null;
    } catch {
      return null;
    }
  });

  const [modalLoginAberto, setModalLoginAberto] = useState(false);
  const [motivoLogin, setMotivoLogin] = useState('');
  const [acaoPendente, setAcaoPendente] = useState(null);

  const salvarSessao = useCallback((dadosUsuario) => {
    setUsuario(dadosUsuario);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dadosUsuario));
  }, []);

  /** motivo: texto curto que completa "Entre para ...", ex.: "seguir Pitty". */
  const abrirLogin = useCallback((callback = null, motivo = '') => {
    setAcaoPendente(typeof callback === 'function' ? () => callback : null);
    setMotivoLogin(motivo);
    setModalLoginAberto(true);
  }, []);

  const fecharLogin = useCallback(() => {
    setModalLoginAberto(false);
    setAcaoPendente(null);
    setMotivoLogin('');
  }, []);

  const exigirLogin = useCallback(
    (callback, motivo = '') => {
      if (usuario) {
        callback(usuario);
        return;
      }
      abrirLogin(callback, motivo);
    },
    [usuario, abrirLogin],
  );

  const entrar = useCallback(
    async (email, senha) => {
      const dadosUsuario = await dados.entrar(email, senha);
      salvarSessao(dadosUsuario);
      setModalLoginAberto(false);
      if (acaoPendente) {
        const acao = acaoPendente;
        setAcaoPendente(null);
        // Espera o React aplicar o novo usuário antes de concluir a ação
        setTimeout(() => acao(dadosUsuario), 0);
      }
      return dadosUsuario;
    },
    [acaoPendente, salvarSessao],
  );

  /** O cadastro não conclui a ação pendente: antes a pessoa passa pelo onboarding. */
  const cadastrar = useCallback(
    async (payload) => {
      const dadosUsuario = await dados.cadastrar(payload);
      salvarSessao(dadosUsuario);
      setModalLoginAberto(false);
      setAcaoPendente(null);
      return dadosUsuario;
    },
    [salvarSessao],
  );

  const atualizarSessao = useCallback((dadosAtualizados) => salvarSessao(dadosAtualizados), [salvarSessao]);

  const sair = useCallback(() => {
    setUsuario(null);
    localStorage.removeItem(STORAGE_KEY);
    definirToken(null);
  }, []);

  // Ao abrir o site, busca no banco a foto, o @ e os gêneros: podem ter mudado em outro aparelho.
  // Só para contas da API; sem servidor, a sessão salva continua valendo.
  const usuarioId = usuario?.id;
  const daApi = Boolean(usuario && !usuario.origem);
  const { versao: versaoConexao } = useConexao();
  useEffect(() => {
    if (!daApi) return undefined;
    let ativo = true;
    dados
      .buscarMeuPerfilNoServidor()
      .then((servidor) => {
        if (!ativo || !servidor) return;
        setUsuario((atual) => {
          if (!atual || Number(atual.id) !== Number(servidor.id)) return atual;
          const novo = { ...atual, ...servidor };
          localStorage.setItem(STORAGE_KEY, JSON.stringify(novo));
          return novo;
        });
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [daApi, usuarioId, versaoConexao]);

  // A API recusou o token (venceu ou é inválido): encerra a sessão e pede login de novo
  useEffect(() => {
    const aoExpirar = () => {
      if (!localStorage.getItem(STORAGE_KEY)) return;
      sair();
      abrirLogin(null, 'continuar');
    };
    window.addEventListener(EVENTO_SESSAO_EXPIRADA, aoExpirar);
    return () => window.removeEventListener(EVENTO_SESSAO_EXPIRADA, aoExpirar);
  }, [sair, abrirLogin]);

  return (
    <AuthContext.Provider
      value={{
        usuario,
        estaLogado: Boolean(usuario),
        modalLoginAberto,
        motivoLogin,
        abrirLogin,
        fecharLogin,
        exigirLogin,
        entrar,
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
