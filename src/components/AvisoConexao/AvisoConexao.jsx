import { useState } from 'react';
import { CloudOff, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useConexao } from '../../hooks/useConexao';
import { verificarServidor } from '../../services/dados';
import styles from './AvisoConexao.module.css';

/**
 * Faixa no topo enquanto o servidor não responde. Some sozinha quando a API volta
 * (o app confere a cada 15 s), ou na hora, com "Tentar agora".
 */
export function AvisoConexao() {
  const { semServidor } = useConexao();
  const { usuario } = useAuth();
  const [conferindo, setConferindo] = useState(false);

  if (!semServidor) return null;

  // Conta do banco: nada é salvo até voltar. Visitante e contas de exemplo: fica só neste navegador
  const contaDoBanco = usuario && !usuario.origem;
  const texto = contaDoBanco
    ? 'Sem conexão com o servidor. Você vê dados de demonstração, e o que publicar agora não será salvo.'
    : 'Sem conexão com o servidor. Mostrando dados de demonstração; o que você fizer fica só neste navegador.';

  const tentar = async () => {
    setConferindo(true);
    await verificarServidor();
    setConferindo(false);
  };

  return (
    <div className={styles.faixa} role="status" aria-live="polite">
      <CloudOff size={16} aria-hidden="true" className={styles.icone} />
      <span className={styles.texto}>{texto}</span>
      <button type="button" className={styles.botao} onClick={tentar} disabled={conferindo}>
        <RefreshCw size={14} aria-hidden="true" className={conferindo ? styles.girando : ''} />
        {conferindo ? 'Conferindo...' : 'Tentar agora'}
      </button>
    </div>
  );
}
