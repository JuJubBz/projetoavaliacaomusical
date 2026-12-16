import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as dados from '../services/dados';
import { nomePublico } from '../utils/formatar';
import { useAuth } from './AuthContext';
import { useSocial } from './SocialContext';

/**
 * RF32 · Central de notificações (E1).
 * Gera notificações a partir dos dados reais da rede e avaliações do usuário
 * (novos seguidores, amizades, votos recebidos e avaliações de amigos) e
 * guarda o estado de leitura por usuário no navegador.
 */
const NotificacoesContext = createContext(null);

function lerLidas(usuarioId) {
  if (!usuarioId) return [];
  try {
    return JSON.parse(localStorage.getItem(`riffreview_notif_lidas_${usuarioId}`)) || [];
  } catch {
    return [];
  }
}

export function NotificacoesProvider({ children }) {
  const { usuario } = useAuth();
  const { ehAmigo } = useSocial();
  const [itensBrutos, setItensBrutos] = useState([]);
  const [lidas, setLidas] = useState(() => lerLidas(usuario?.id));

  useEffect(() => {
    setLidas(lerLidas(usuario?.id));
  }, [usuario?.id]);

  useEffect(() => {
    if (!usuario?.id) {
      setItensBrutos([]);
      return undefined;
    }
    let ativo = true;

    Promise.all([
      dados.buscarRede(usuario.id).catch(() => null),
      dados.listarAvaliacoesDoAutor(usuario.id).catch(() => []),
      // Só as mais recentes: o aviso mostra no máximo 6 avaliações novas de amigos
      dados.listarAvaliacoesPagina({ ordem: 'recentes' }, 0).then((r) => r.itens).catch(() => []),
    ]).then(([rede, minhasAvaliacoes, todas]) => {
      if (!ativo) return;
      const lista = [];

      // 1. Novos seguidores e novas amizades
      (rede?.seguidores || []).forEach((seg) => {
        const amigo = ehAmigo(seg.id);
        lista.push({
          id: amigo ? `amizade-${seg.id}` : `seguidor-${seg.id}`,
          tipo: amigo ? 'amizade' : 'seguidor',
          texto: amigo
            ? `${nomePublico(seg)} e você agora são amigos.`
            : `${nomePublico(seg)} começou a seguir você.`,
          userId: seg.id,
        });
      });

      // 2. Votos recebidos nas minhas avaliações
      (minhasAvaliacoes || []).forEach((av) => {
        // Só os likes (Útil) viram aviso; dislike não gera notificação
        const total = av.util || 0;
        if (total > 0) {
          lista.push({
            id: `votos-${av.id}-${total}`,
            tipo: 'voto',
            texto: `Sua avaliação de "${av.obraTitulo}" recebeu ${total} ${total === 1 ? 'voto' : 'votos'}.`,
            avaliacao: av,
          });
        }
      });

      // 3. Novas avaliações de amigos
      (todas || [])
        .filter((av) => Number(av.autorId) !== Number(usuario.id) && ehAmigo(av.autorId))
        .slice(0, 6)
        .forEach((av) => {
          lista.push({
            id: `amigo-av-${av.id}`,
            tipo: 'avaliacao',
            texto: `${av.autorNome} (amigo) avaliou "${av.obraTitulo}" com ${av.nota}★.`,
            avaliacao: av,
          });
        });

      setItensBrutos(lista);
    });

    return () => {
      ativo = false;
    };
  }, [usuario?.id, ehAmigo]);

  const salvarLidas = useCallback(
    (novas) => {
      setLidas(novas);
      if (usuario?.id) {
        try {
          localStorage.setItem(`riffreview_notif_lidas_${usuario.id}`, JSON.stringify(novas));
        } catch {
          // ignora erro de armazenamento
        }
      }
    },
    [usuario?.id],
  );

  const marcarComoLida = useCallback(
    (id) => {
      if (!lidas.includes(id)) {
        salvarLidas([...lidas, id]);
      }
    },
    [lidas, salvarLidas],
  );

  const marcarTodasComoLidas = useCallback(() => {
    salvarLidas(itensBrutos.map((n) => n.id));
  }, [itensBrutos, salvarLidas]);

  const notificacoes = useMemo(() => {
    const setLidas = new Set(lidas);
    return itensBrutos.map((item) => ({ ...item, lida: setLidas.has(item.id) }));
  }, [itensBrutos, lidas]);

  const naoLidas = useMemo(() => notificacoes.filter((n) => !n.lida).length, [notificacoes]);

  return (
    <NotificacoesContext.Provider
      value={{ notificacoes, naoLidas, marcarComoLida, marcarTodasComoLidas }}
    >
      {children}
    </NotificacoesContext.Provider>
  );
}

export function useNotificacoes() {
  const ctx = useContext(NotificacoesContext);
  if (!ctx) throw new Error('useNotificacoes deve ser usado dentro de NotificacoesProvider');
  return ctx;
}
