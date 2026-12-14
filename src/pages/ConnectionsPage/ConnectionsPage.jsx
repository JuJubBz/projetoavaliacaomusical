import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Search, UserMinus } from 'lucide-react';
import { Avatar } from '../../components/Avatar/Avatar';
import { BotaoSeguir, BotaoSeguirArtista } from '../../components/BotaoSeguir/BotaoSeguir';
import { useAuth } from '../../context/AuthContext';
import { useSocial } from '../../context/SocialContext';
import { useUi } from '../../context/UiContext';
import * as dados from '../../services/dados';
import { nomePublico } from '../../utils/formatar';
import styles from './ConnectionsPage.module.css';

/**
 * D3 · Conexões do perfil (RF26 e RF27).
 * Exibe abas de Seguidores, Seguindo (com filtro Pessoas / Artistas), Amigos
 * e Amigos em comum (no perfil de outra pessoa), além de campo de pesquisa.
 * Quando o dono visualiza Seguidores, pode remover um seguidor (RF27).
 */
export function ConnectionsPage({ userId, abaInicial = 'seguidores', navegar }) {
  const { usuario } = useAuth();
  const { ehAmigo, removerSeguidor } = useSocial();
  const { avisar } = useUi();

  const [pessoa, setPessoa] = useState(null);
  const [rede, setRede] = useState({ seguidores: [], seguindo: [], artistas: [] });
  const [aba, setAba] = useState(abaInicial || 'seguidores');
  const [filtroTipo, setFiltroTipo] = useState('todos'); // todos | pessoas | artistas (na aba Seguindo)
  const [busca, setBusca] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [removendoId, setRemovendoId] = useState(null);

  const ehDono = Boolean(usuario && Number(usuario.id) === Number(userId));

  useEffect(() => {
    setAba(abaInicial || 'seguidores');
  }, [abaInicial]);

  useEffect(() => {
    if (!userId) return undefined;
    let ativo = true;
    setCarregando(true);

    Promise.all([dados.buscarPerfil(userId), dados.buscarRede(userId)])
      .then(([p, r]) => {
        if (!ativo) return;
        setPessoa(p);
        setRede(r || { seguidores: [], seguindo: [], artistas: [] });
      })
      .catch(() => {
        if (ativo) avisar('Não foi possível carregar as conexões.', { tipo: 'erro' });
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [userId, avisar]);

  const amigos = useMemo(() => {
    const segIds = new Set((rede.seguidores || []).map((u) => Number(u.id)));
    return (rede.seguindo || []).filter((u) => segIds.has(Number(u.id)));
  }, [rede]);

  const amigosEmComum = useMemo(() => {
    if (ehDono || !usuario) return [];
    return amigos.filter((u) => ehAmigo(u.id));
  }, [amigos, ehDono, usuario, ehAmigo]);

  const handleRemoverSeguidor = async (seguidor) => {
    setRemovendoId(seguidor.id);
    try {
      await removerSeguidor(seguidor.id);
      setRede((atual) => ({
        ...atual,
        seguidores: atual.seguidores.filter((s) => Number(s.id) !== Number(seguidor.id)),
      }));
      avisar(`${nomePublico(seguidor)} foi removido(a) dos seus seguidores.`);
    } catch (err) {
      avisar(err.message || 'Não foi possível remover o seguidor.', { tipo: 'erro' });
    } finally {
      setRemovendoId(null);
    }
  };

  const termo = busca.trim().toLowerCase();
  const filtraPessoa = (u) => {
    if (!termo) return true;
    const nome = nomePublico(u).toLowerCase();
    const user = (u.username || '').toLowerCase();
    return nome.includes(termo) || user.includes(termo);
  };
  const filtraArtista = (a) => {
    if (!termo) return true;
    return (a.nome || '').toLowerCase().includes(termo) || (a.genero || '').toLowerCase().includes(termo);
  };

  const abas = [
    { id: 'seguidores', rotulo: `Seguidores (${rede.seguidores.length})` },
    { id: 'seguindo', rotulo: `Seguindo (${rede.seguindo.length + rede.artistas.length})` },
    { id: 'amigos', rotulo: `Amigos (${amigos.length})` },
    ...(!ehDono && usuario ? [{ id: 'comum', rotulo: `Em comum (${amigosEmComum.length})` }] : []),
  ];

  const renderPessoa = (u, permitirRemover = false) => {
    const nome = nomePublico(u);
    const souEu = usuario && Number(usuario.id) === Number(u.id);
    return (
      <li key={`u-${u.id}`} className={styles.item}>
        <button
          type="button"
          className={styles.itemLink}
          onClick={() => navegar('perfil', { userId: u.id })}
        >
          <Avatar nome={nome} foto={u.foto} cor={u.cor || '#14532d'} tamanho={44} comIniciais />
          <div className={styles.itemInfo}>
            <strong>{nome}</strong>
            {u.username && <span>@{u.username}</span>}
          </div>
        </button>
        <div className={styles.itemAcoes}>
          {!souEu && <BotaoSeguir pessoaId={u.id} nome={nome} compacto />}
          {permitirRemover && (
            <button
              type="button"
              className="btn btn-outline"
              disabled={removendoId === u.id}
              onClick={() => handleRemoverSeguidor(u)}
              title="Remover seguidor"
            >
              <UserMinus size={15} aria-hidden="true" />
              {removendoId === u.id ? '...' : 'Remover'}
            </button>
          )}
        </div>
      </li>
    );
  };

  const renderArtista = (a) => (
    <li key={`a-${a.id}`} className={styles.item}>
      <button
        type="button"
        className={styles.itemLink}
        onClick={() => navegar('artista', { artistaId: a.id })}
      >
        <img
          src={a.fotoUrl || 'https://picsum.photos/seed/artist-placeholder/100/100'}
          alt={a.nome}
          className={styles.artistaFoto}
        />
        <div className={styles.itemInfo}>
          <strong>{a.nome}</strong>
          <span>Artista • {a.genero}</span>
        </div>
      </button>
      <div className={styles.itemAcoes}>
        <BotaoSeguirArtista artistaId={a.id} nome={a.nome} />
      </div>
    </li>
  );

  const listaSeguidores = rede.seguidores.filter(filtraPessoa);
  const listaSeguindoPessoas = filtroTipo === 'artistas' ? [] : rede.seguindo.filter(filtraPessoa);
  const listaSeguindoArtistas = filtroTipo === 'pessoas' ? [] : rede.artistas.filter(filtraArtista);
  const listaAmigos = amigos.filter(filtraPessoa);
  const listaComum = amigosEmComum.filter(filtraPessoa);

  return (
    <section className={styles.pagina}>
      <header className={styles.topo}>
        <button
          type="button"
          className={styles.voltar}
          onClick={() => navegar('perfil', { userId })}
          aria-label="Voltar ao perfil"
        >
          <ArrowLeft size={18} aria-hidden="true" /> Voltar ao perfil
        </button>
        <h1>Conexões de {pessoa ? nomePublico(pessoa) : '...'}</h1>
      </header>

      <div className={styles.abas} role="tablist" aria-label="Listas de conexões">
        {abas.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={aba === item.id}
            className={`${styles.aba} ${aba === item.id ? styles.abaAtiva : ''}`}
            onClick={() => setAba(item.id)}
          >
            {item.rotulo}
          </button>
        ))}
      </div>

      <div className={styles.controles}>
        <div className={styles.buscaWrap}>
          <Search size={16} className={styles.buscaIcone} aria-hidden="true" />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Filtrar conexões por nome ou @"
            aria-label="Filtrar conexões"
          />
        </div>

        {aba === 'seguindo' && (
          <div className={styles.filtrosTipo} role="group" aria-label="Filtrar por tipo">
            {[
              ['todos', 'Todos'],
              ['pessoas', 'Pessoas'],
              ['artistas', 'Artistas'],
            ].map(([valor, rotulo]) => (
              <button
                key={valor}
                type="button"
                className={`${styles.chip} ${filtroTipo === valor ? styles.chipAtivo : ''}`}
                onClick={() => setFiltroTipo(valor)}
              >
                {rotulo}
              </button>
            ))}
          </div>
        )}
      </div>

      {carregando ? (
        <p className={styles.vazio}>Carregando conexões...</p>
      ) : (
        <ul className={styles.lista}>
          {aba === 'seguidores' &&
            (listaSeguidores.length > 0 ? (
              listaSeguidores.map((u) => renderPessoa(u, ehDono))
            ) : (
              <li className="empty-state">Nenhum seguidor encontrado.</li>
            ))}

          {aba === 'seguindo' &&
            (listaSeguindoPessoas.length + listaSeguindoArtistas.length > 0 ? (
              <>
                {listaSeguindoPessoas.map((u) => renderPessoa(u, false))}
                {listaSeguindoArtistas.map((a) => renderArtista(a))}
              </>
            ) : (
              <li className="empty-state">Nenhuma pessoa ou artista seguido encontrado.</li>
            ))}

          {aba === 'amigos' &&
            (listaAmigos.length > 0 ? (
              listaAmigos.map((u) => renderPessoa(u, false))
            ) : (
              <li className="empty-state">Nenhum amigo encontrado.</li>
            ))}

          {aba === 'comum' &&
            (listaComum.length > 0 ? (
              listaComum.map((u) => renderPessoa(u, false))
            ) : (
              <li className="empty-state">Nenhum amigo em comum encontrado.</li>
            ))}
        </ul>
      )}
    </section>
  );
}
