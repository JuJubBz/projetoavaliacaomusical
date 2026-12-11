import { createContext, useCallback, useContext, useState } from 'react';
import { api } from '../services/api';

const STORAGE_KEY = 'riffreview_usuario';
const AuthContext = createContext(null);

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
    const [acaoPendente, setAcaoPendente] = useState(null);

    const salvarSessao = useCallback((dadosUsuario) => {
        setUsuario(dadosUsuario);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(dadosUsuario));
    }, []);

    const abrirLogin = useCallback((callback = null) => {
        if (typeof callback === 'function') {
            setAcaoPendente(() => callback);
        } else {
            setAcaoPendente(null);
        }
        setModalLoginAberto(true);
    }, []);

    const fecharLogin = useCallback(() => {
        setModalLoginAberto(false);
        setAcaoPendente(null);
    }, []);

    const exigirLogin = useCallback(
        (callback) => {
            if (usuario) {
                callback();
                return;
            }
            abrirLogin(callback);
        },
        [usuario, abrirLogin],
    );

    const concluirPosLogin = useCallback(
        (dadosUsuario) => {
            salvarSessao(dadosUsuario);
            setModalLoginAberto(false);
            if (acaoPendente) {
                const fn = acaoPendente;
                setAcaoPendente(null);
                fn();
            }
        },
        [acaoPendente, salvarSessao],
    );

    const entrar = useCallback(
        async (email, senha) => {
            const dadosUsuario = await api.login({ email, senha });
            concluirPosLogin(dadosUsuario);
            return dadosUsuario;
        },
        [concluirPosLogin],
    );

    const cadastrar = useCallback(
        async (payload) => {
            const dadosUsuario = await api.cadastrarUsuario(payload);
            concluirPosLogin(dadosUsuario);
            return dadosUsuario;
        },
        [concluirPosLogin],
    );

    const atualizarSessao = useCallback(
        (dadosAtualizados) => {
            salvarSessao(dadosAtualizados);
        },
        [salvarSessao],
    );

    const sair = useCallback(() => {
        setUsuario(null);
        localStorage.removeItem(STORAGE_KEY);
    }, []);

    return (
        <AuthContext.Provider
            value={{
                usuario,
                estaLogado: Boolean(usuario),
                modalLoginAberto,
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