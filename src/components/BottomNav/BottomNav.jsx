import { Bell, Compass, House, LayoutGrid, LogIn, Plus, User, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotificacoes } from '../../context/NotificacoesContext';
import styles from './BottomNav.module.css';

/**
 * 5.2 · Barra inferior do celular, com 5 itens:
 * Início, Explorar, "+" em destaque, Notificações (ou Entrar) e Perfil (ou Criar conta).
 * É o único lugar do celular com o + e o sino; o pontinho verde avisa que há notificações não lidas.
 * No computador fica escondida; quem navega é o cabeçalho.
 */
export function BottomNav({ rotaAtual, navegar }) {
  const { usuario, estaLogado, exigirLogin } = useAuth();
  const { naoLidas } = useNotificacoes();

  const item = (ativo, Icone, rotulo, onClick, { aviso = false, ariaLabel } = {}) => (
    <button
      type="button"
      className={`${styles.item} ${ativo ? styles.ativo : ''}`}
      onClick={onClick}
      aria-current={ativo ? 'page' : undefined}
      aria-label={ariaLabel}
    >
      <span className={styles.icone}>
        <Icone size={22} aria-hidden="true" />
        {aviso && <span className={styles.ponto} aria-hidden="true" />}
      </span>
      <span>{rotulo}</span>
    </button>
  );

  const ehMeuPerfil = estaLogado && (rotaAtual === 'perfil' || rotaAtual === 'configuracoes');

  return (
    <nav className={styles.barra} aria-label="Navegação inferior">
      {item(rotaAtual === 'inicio', House, 'Início', () => navegar('inicio'))}
      {item(rotaAtual === 'explorar', LayoutGrid, 'Explorar', () => navegar('explorar'))}

      <button
        type="button"
        className={styles.mais}
        onClick={() => exigirLogin(() => navegar('criar'), 'avaliar')}
        aria-label="Nova avaliação"
      >
        <Plus size={26} strokeWidth={2.4} />
      </button>

      {estaLogado
        ? item(rotaAtual === 'notificacoes', Bell, 'Notificações', () => navegar('notificacoes'), {
            aviso: naoLidas > 0,
            ariaLabel: naoLidas > 0 ? `Notificações, ${naoLidas} não lidas` : undefined,
          })
        : item(false, LogIn, 'Entrar', () => navegar('entrar'))}

      {estaLogado
        ? item(ehMeuPerfil, User, 'Perfil', () => navegar('perfil', { userId: usuario.id }))
        : item(false, UserPlus, 'Criar conta', () => navegar('cadastro'))}
    </nav>
  );
}

// Compass fica disponível caso a equipe prefira esse ícone para Explorar
export const IconeExplorarAlternativo = Compass;
