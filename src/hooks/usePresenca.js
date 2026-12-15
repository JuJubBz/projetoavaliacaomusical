import { useEffect, useState } from 'react';

/** Duração padrão da saída, igual a --dur-media em tokens.css. */
export const DURACAO_SAIDA = 220;

/**
 * Mantém um modal na tela por mais um instante depois de fechado, para ele sair com animação.
 *
 *   const card = usePresenca(cardAberto);
 *   {card.valor && <CardModal avaliacao={card.valor} saindo={card.saindo} />}
 *
 * valor: o que está aberto, ou o último valor enquanto sai. saindo: true durante a saída.
 */
export function usePresenca(valor, duracao = DURACAO_SAIDA) {
  const [ultimo, setUltimo] = useState(valor);

  useEffect(() => {
    if (valor) {
      setUltimo(valor);
      return undefined;
    }
    const espera = setTimeout(() => setUltimo(null), duracao);
    return () => clearTimeout(espera);
  }, [valor, duracao]);

  const aberto = Boolean(valor);
  return { valor: aberto ? valor : ultimo, saindo: !aberto && Boolean(ultimo) };
}
