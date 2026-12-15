import { useSyncExternalStore } from 'react';
import { estadoConexao, ouvirConexao } from '../services/dados';

/**
 * Estado da conexão com a API.
 * semServidor: true enquanto o app usa os dados de exemplo.
 * versao: sobe cada vez que o servidor volta; use nas dependências de um useEffect para recarregar.
 */
export function useConexao() {
  return useSyncExternalStore(ouvirConexao, estadoConexao);
}
