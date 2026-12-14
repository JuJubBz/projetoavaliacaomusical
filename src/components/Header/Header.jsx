import { nomePublico } from '../../utils/formatar';
import { Bell, Plus, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNotificacoes } from '../../context/NotificacoesContext';
import { useSocial } from '../../context/SocialContext';
import { api } from '../../services/api';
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
  const { naoLidas } = useNotificacoes();
  const [termo, setTermo] = useState('');
  const [sugestoes, setSugestoes] = useState(null);
  const [sugestoesAbertas, setSugestoesAbertas] = useState(false);
  const [menuAberto, setMenuAberto] = useState(false);
  const menuRef = useRef(null);
  const buscaRef = useRef(null);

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

  // RF12: fecha o dropdown de sugestões ao clicar fora ou pressionar Escape
  useEffect(() => {
    if (!sugestoesAbertas) return undefined;
    const fechar = (e) => !buscaRef.current?.contains(e.target) && setSugestoesAbertas(false);
    const esc = (e) => e.key === 'Escape' && setSugestoesAbertas(false);
    document.addEventListener('mousedown', fechar);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', fechar);
      document.removeEventListener('keydown', esc);
    };
  }, [sugestoesAbertas]);

  // RF12: sugestões enquanto digita (com debounce de 280 ms)
  useEffect(() => {
    const limpo = termo.trim();
    if (limpo.length < 2) {
      setSugestoes(null);
      return undefined;
    }
    let ativo = true;
    const timer = setTimeout(() => {
      api
        .buscar(limpo)
        .then((res) => {
          if (ativo) {
            setSugestoes(res);
            setSugestoesAbertas(true);
          }
        })
        .catch(() => {});
    }, 280);
    return () => {
      ativo = false;
      clearTimeout(timer);
    };
  }, [termo]);

  const handleBuscar = (e) => {
    e.preventDefault();
    if (termo.trim()) {
      setSugestoesAbertas(false);
      onBuscar(termo.trim());
    }
  };

  const abrirSugestao = (pagina, params) => {
    setSugestoesAbertas(false);
    navegar(pagina, params);
  };

  const avaliar = () => exigirLogin(() => navegar('criar'), 'avaliar');

  // RF32: abre a Central de notificações (E1)
  const abrirNotificacoes = () => navegar('notificacoes');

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

        <form className={styles.busca} onSubmit={handleBuscar} role="search" ref={buscaRef}>
          <Search size={18} className={styles.buscaIcone} aria-hidden="true" />
          <input
            type="search"
            placeholder="Buscar músicas, álbuns, artistas ou pessoas"
            value={termo}
            onChange={(e) => setTermo(e.target.value)}
            onFocus={() => sugestoes && setSugestoesAbertas(true)}
            aria-label="Buscar no RiffReview"
            aria-expanded={Boolean(sugestoesAbertas && sugestoes)}
          />

          {sugestoesAbertas && sugestoes && (
            <div className={styles.sugestoes} role="listbox" aria-label="Sugestões de busca">
              {sugestoes.artistas?.slice(0, 3).map((art) => (
                <button
                  key={`art-${art.id}`}
                  type="button"
                  className={styles.sugestaoItem}
                  onClick={() => abrirSugestao('artista', { artistaId: art.id })}
                >
                  <span className={styles.sugestaoTag}>Artista</span>
                  <span className={styles.sugestaoNome}>{art.nome}</span>
                </button>
              ))}
              {sugestoes.obras?.slice(0, 3).map((obra) => (
                <button
                  key={`obra-${obra.id}`}
                  type="button"
                  className={styles.sugestaoItem}
                  onClick={() => abrirSugestao('obra', { obraId: obra.id })}
                >
                  <span className={styles.sugestaoTag}>{obra.tipo === 'ALBUM' ? 'Álbum' : 'Música'}</span>
                  <span className={styles.sugestaoNome}>
                    {obra.titulo} — {obra.artistaNome}
                  </span>
                </button>
              ))}
              {sugestoes.usuarios?.slice(0, 3).map((user) => (
                <button
                  key={`user-${user.id}`}
                  type="button"
                  className={styles.sugestaoItem}
                  onClick={() => abrirSugestao('perfil', { userId: user.id })}
                >
                  <span className={styles.sugestaoTag}>Pessoa</span>
                  <span className={styles.sugestaoNome}>{nomePublico(user)}</span>
                </button>
              ))}
              {!sugestoes.artistas?.length && !sugestoes.obras?.length && !sugestoes.usuarios?.length && (
                <p className={styles.sugestaoVazia}>Pressione Enter para buscar no Deezer também.</p>
              )}
              <button
                type="button"
                className={styles.sugestaoTodos}
                onClick={() => {
                  setSugestoesAbertas(false);
                  onBuscar(termo.trim());
                }}
              >
                Ver todos os resultados para “{termo.trim()}”
              </button>
            </div>
          )}
        </form>

        {/* Celular: lupa e sino no topo */}
        <div className={styles.acoesCelular}>
          <button type="button" className={styles.icone} onClick={() => navegar('busca')} aria-label="Buscar">
            <Search size={22} />
          </button>
          {estaLogado ? (
            <button
              type="button"
              className={styles.icone}
              onClick={abrirNotificacoes}
              aria-label={`Notificações, ${naoLidas} não lidas`}
            >
              <Bell size={22} />
              {naoLidas > 0 && <span className={styles.ponto} aria-hidden="true" />}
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
              <button
                type="button"
                className={styles.sino}
                onClick={abrirNotificacoes}
                aria-label={`Notificações, ${naoLidas} não lidas`}
              >
                <Bell size={24} />
                {naoLidas > 0 && <span className={styles.contagem}>{naoLidas}</span>}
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
