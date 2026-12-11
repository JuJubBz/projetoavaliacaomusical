import { nomePublico } from '../../utils/formatar';
import { Bell, Plus, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocial } from '../../context/SocialContext';
import { useUi } from '../../context/UiContext';
import { Avatar } from '../Avatar/Avatar';
import { Logo } from '../Logo/Logo';
import styles from './Header.module.css';

/**
 * 5.1 · Cabeçalho do computador (fixo, 64 px) e 5.2 · barra superior do celular.
 * Visitante: + Avaliar (abre o popup de login), Entrar e Criar conta.
 * Logado: + Avaliar, sino com contagem e avatar com menu.
 */
export function Header({ rotaAtual, navegar, onBuscar }) {
  const { usuario, estaLogado, exigirLogin, sair } = useAuth();
  const { perfil } = useSocial();
  const { avisar } = useUi();
  const [termo, setTermo] = useState('');
  const [menuAberto, setMenuAberto] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuAberto) return undefined;
    const fechar = (e) => !menuRef.current?.contains(e.target) && setMenuAberto(false);
    const esc = (e) => e.key === 'Escape' && setMenuAberto(false);
    document.addEventListener('mousedown', fechar);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', fechar);
      document.removeEventListener('keydown', esc);
    };
  }, [menuAberto]);

  const handleBuscar = (e) => {
    e.preventDefault();
    if (termo.trim()) onBuscar(termo.trim());
  };

  const avaliar = () => exigirLogin(() => navegar('criar'), 'avaliar');

  // As notificações (E1) entram na próxima etapa
  const abrirNotificacoes = () => avisar('As notificações chegam na próxima etapa.');

  const irPara = (pagina, params) => {
    setMenuAberto(false);
    navegar(pagina, params);
  };

  const link = (pagina, texto) => (
    <button
      type="button"
      className={`${styles.link} ${rotaAtual === pagina ? styles.linkAtivo : ''}`}
      onClick={() => navegar(pagina)}
      aria-current={rotaAtual === pagina ? 'page' : undefined}
    >
      {texto}
    </button>
  );

  return (
    <header className={styles.cabecalho}>
      <div className={styles.interno}>
        <Logo onClick={() => navegar('inicio')} />

        <nav className={styles.links} aria-label="Navegação principal">
          {link('inicio', 'Início')}
          {link('explorar', 'Explorar')}
        </nav>

        <form className={styles.busca} onSubmit={handleBuscar} role="search">
          <Search size={18} className={styles.buscaIcone} aria-hidden="true" />
          <input
            type="search"
            placeholder="Buscar músicas, álbuns, artistas ou pessoas"
            value={termo}
            onChange={(e) => setTermo(e.target.value)}
            aria-label="Buscar no RiffReview"
          />
        </form>

        {/* Celular: lupa e sino no topo */}
        <div className={styles.acoesCelular}>
          <button type="button" className={styles.icone} onClick={() => navegar('busca')} aria-label="Buscar">
            <Search size={22} />
          </button>
          {estaLogado ? (
            <button type="button" className={styles.icone} onClick={abrirNotificacoes} aria-label="Notificações, 3 não lidas">
              <Bell size={22} />
              <span className={styles.ponto} aria-hidden="true" />
            </button>
          ) : (
            <button type="button" className={styles.entrarCelular} onClick={() => navegar('entrar')}>
              Entrar
            </button>
          )}
        </div>

        {/* Computador */}
        <div className={styles.acoes}>
          {estaLogado ? (
            <>
              <button type="button" className="btn btn-primary" onClick={avaliar}>
                <Plus size={16} aria-hidden="true" /> Avaliar
              </button>
              <button type="button" className={styles.sino} onClick={abrirNotificacoes} aria-label="Notificações, 3 não lidas">
                <Bell size={24} />
                <span className={styles.contagem}>3</span>
              </button>
              <div className={styles.menuEnvoltorio} ref={menuRef}>
                <button
                  type="button"
                  className={styles.avatarBotao}
                  onClick={() => setMenuAberto((v) => !v)}
                  aria-haspopup="menu"
                  aria-expanded={menuAberto}
                  aria-label={`Menu de ${nomePublico(usuario)}`}
                >
                  <Avatar nome={nomePublico(usuario)} foto={perfil?.foto} tamanho={36} />
                </button>
                {menuAberto && (
                  <div className={styles.menu} role="menu">
                    <div className={styles.menuTopo}>
                      <strong>{nomePublico(usuario)}</strong>
                      {perfil?.username && <span>@{perfil.username}</span>}
                    </div>
                    <button type="button" role="menuitem" onClick={() => irPara('perfil', { userId: usuario.id })}>
                      Meu perfil
                    </button>
                    <button type="button" role="menuitem" onClick={() => irPara('configuracoes', { secao: 'perfil' })}>
                      Configurações
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuAberto(false);
                        avisar('A página Sobre chega na próxima etapa.');
                      }}
                    >
                      Sobre
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      className={styles.sair}
                      onClick={() => {
                        setMenuAberto(false);
                        sair();
                        navegar('inicio');
                      }}
                    >
                      Sair
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <button type="button" className="btn btn-outline" onClick={avaliar}>
                <Plus size={16} aria-hidden="true" /> Avaliar
              </button>
              <button type="button" className={styles.entrar} onClick={() => navegar('entrar')}>
                Entrar
              </button>
              <button type="button" className="btn btn-primary" onClick={() => navegar('cadastro')}>
                Criar conta
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
