import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { ConfirmModal } from '../components/ConfirmModal/ConfirmModal';
import { Toast } from '../components/Toast/Toast';
import { usePresenca } from '../hooks/usePresenca';

/**
 * Avisos rápidos (F2) e modal de confirmação (F1), disponíveis para qualquer tela:
 *   const { avisar, confirmar } = useUi();
 *   avisar('Link copiado');
 *   if (await confirmar({ titulo: 'Excluir avaliação?', ... })) { ... }
 */
const UiContext = createContext(null);

export function UiProvider({ children }) {
  const [aviso, setAviso] = useState(null);
  const [confirmacao, setConfirmacao] = useState(null);
  const temporizador = useRef(null);

  const avisar = useCallback((texto, opcoes = {}) => {
    clearTimeout(temporizador.current);
    setAviso({ texto, tipo: opcoes.tipo || 'sucesso', acao: opcoes.acao || null, id: Date.now() });
    temporizador.current = setTimeout(() => setAviso(null), opcoes.duracao || 4000);
  }, []);

  const fecharAviso = useCallback(() => {
    clearTimeout(temporizador.current);
    setAviso(null);
  }, []);

  /** Devolve uma Promise que resolve true (confirmou) ou false (cancelou). */
  const confirmar = useCallback(
    (opcoes) =>
      new Promise((resolve) => {
        setConfirmacao({ ...opcoes, resolve });
      }),
    [],
  );

  // Ficam na tela mais um instante depois de fechar, para sair com animação
  const confirmacaoNaTela = usePresenca(confirmacao);
  const avisoNaTela = usePresenca(aviso);

  const responder = (resposta) => {
    confirmacao?.resolve(resposta);
    setConfirmacao(null);
  };

  return (
    <UiContext.Provider value={{ avisar, confirmar }}>
      {children}
      {confirmacaoNaTela.valor && (
        <ConfirmModal
          titulo={confirmacaoNaTela.valor.titulo}
          texto={confirmacaoNaTela.valor.texto}
          textoAcao={confirmacaoNaTela.valor.textoAcao}
          perigo={confirmacaoNaTela.valor.perigo}
          saindo={confirmacaoNaTela.saindo}
          onConfirmar={() => responder(true)}
          onCancelar={() => responder(false)}
        />
      )}
      {avisoNaTela.valor && (
        <Toast key={avisoNaTela.valor.id} {...avisoNaTela.valor} saindo={avisoNaTela.saindo} onFechar={fecharAviso} />
      )}
    </UiContext.Provider>
  );
}

export function useUi() {
  const ctx = useContext(UiContext);
  if (!ctx) throw new Error('useUi deve ser usado dentro de UiProvider');
  return ctx;
}
