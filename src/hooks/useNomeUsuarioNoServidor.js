import { useEffect, useState } from 'react';
import { nomeUsuarioDisponivelNoServidor } from '../services/dados';

/**
 * Pergunta à API se o @ está livre enquanto a pessoa digita (espera 400 ms sem digitar).
 * Devolve 'verificando', 'livre', 'ocupado' ou null (formato inválido, sem servidor ou ainda não perguntou).
 */
export function useNomeUsuarioNoServidor(nomeUsuario, formatoValido) {
  const [estado, setEstado] = useState(null);

  useEffect(() => {
    if (!formatoValido) {
      setEstado(null);
      return undefined;
    }
    let ativo = true;
    setEstado('verificando');
    const espera = setTimeout(async () => {
      const disponivel = await nomeUsuarioDisponivelNoServidor(nomeUsuario);
      if (!ativo) return;
      setEstado(disponivel === null ? null : disponivel ? 'livre' : 'ocupado');
    }, 400);
    return () => {
      ativo = false;
      clearTimeout(espera);
    };
  }, [nomeUsuario, formatoValido]);

  return estado;
}
