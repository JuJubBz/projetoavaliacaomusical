import { Bell, CheckCheck, Heart, MessageSquare, Sparkles, UserCheck, UserPlus } from 'lucide-react';
import { useNotificacoes } from '../../context/NotificacoesContext';
import styles from './NotificationsPage.module.css';

const ICONES = {
  seguidor: UserPlus,
  amizade: UserCheck,
  voto: Heart,
  comentario: MessageSquare,
  avaliacao: Sparkles,
};

/**
 * E1 · Central de notificações (RF32).
 * Exibe notificações de novos seguidores, novas amizades, votos recebidos
 * e novas avaliações de amigos, permitindo marcar individualmente ou todas como lidas.
 */
export function NotificationsPage({ navegar, onAbrirCard }) {
  const { notificacoes, naoLidas, marcarComoLida, marcarTodasComoLidas } = useNotificacoes();

  const handleAbrir = (item) => {
    marcarComoLida(item.id);
    if (item.avaliacao && onAbrirCard) {
      onAbrirCard(item.avaliacao);
    } else if (item.userId) {
      navegar('perfil', { userId: item.userId });
    }
  };

  return (
    <section className={styles.pagina}>
      <header className={styles.topo}>
        <div>
          <h1>Notificações</h1>
          <p className={styles.subtitulo}>
            {naoLidas > 0
              ? `Você tem ${naoLidas} ${naoLidas === 1 ? 'notificação não lida' : 'notificações não lidas'}.`
              : 'Tudo em dia por aqui.'}
          </p>
        </div>

        {naoLidas > 0 && (
          <button type="button" className="btn btn-outline" onClick={marcarTodasComoLidas}>
            <CheckCheck size={16} aria-hidden="true" /> Marcar todas como lidas
          </button>
        )}
      </header>

      {notificacoes.length === 0 ? (
        <div className="empty-state">
          <Bell size={28} aria-hidden="true" />
          <p>Nenhuma notificação ainda.</p>
        </div>
      ) : (
        <ul className={styles.lista}>
          {notificacoes.map((item) => {
            const Icone = ICONES[item.tipo] || Bell;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className={`${styles.item} ${!item.lida ? styles.naoLida : ''}`}
                  onClick={() => handleAbrir(item)}
                >
                  <span className={styles.iconeWrap} aria-hidden="true">
                    <Icone size={18} />
                  </span>
                  <span className={styles.texto}>{item.texto}</span>
                  {!item.lida && <span className={styles.ponto} aria-label="Não lida" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
