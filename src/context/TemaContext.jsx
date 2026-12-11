import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const CHAVE = 'riffreview_tema';
const TemaContext = createContext(null);
const consultaEscuro = () => window.matchMedia('(prefers-color-scheme: dark)');

function lerEscolha() {
  try {
    return localStorage.getItem(CHAVE) || 'claro';
  } catch {
    return 'claro';
  }
}

/** "sistema" segue o computador ou celular; os outros valores valem direto. */
const resolver = (escolha) => (escolha === 'sistema' ? (consultaEscuro().matches ? 'escuro' : 'claro') : escolha);

/**
 * Tema claro ou escuro (D6 · Aparência). A escolha fica salva no navegador e vale
 * na hora, sem precisar salvar. O CSS troca as cores pelo atributo data-tema do <html>.
 */
export function TemaProvider({ children }) {
  const [escolha, setEscolha] = useState(lerEscolha);

  useEffect(() => {
    const aplicar = () => {
      document.documentElement.dataset.tema = resolver(escolha);
    };
    aplicar();
    if (escolha !== 'sistema') return undefined;
    // Acompanha a mudança do sistema enquanto a página está aberta
    const consulta = consultaEscuro();
    consulta.addEventListener('change', aplicar);
    return () => consulta.removeEventListener('change', aplicar);
  }, [escolha]);

  const mudarTema = useCallback((nova) => {
    setEscolha(nova);
    try {
      localStorage.setItem(CHAVE, nova);
    } catch {
      // Sem localStorage: vale só até fechar a página
    }
  }, []);

  return <TemaContext.Provider value={{ tema: escolha, mudarTema }}>{children}</TemaContext.Provider>;
}

export function useTema() {
  const ctx = useContext(TemaContext);
  if (!ctx) throw new Error('useTema deve ser usado dentro de TemaProvider');
  return ctx;
}
