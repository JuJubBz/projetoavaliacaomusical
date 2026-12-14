import { useEffect, useState } from 'react';
import { Avatar } from '../../components/Avatar/Avatar';
import { BotaoSeguir } from '../../components/BotaoSeguir/BotaoSeguir';
import { Capa } from '../../components/Capa/Capa';
import { MasonryGrid } from '../../components/MasonryGrid/MasonryGrid';
import { ReviewCard } from '../../components/ReviewCard/ReviewCard';
import { useAuth } from '../../context/AuthContext';
import { useSocial } from '../../context/SocialContext';
import { useUi } from '../../context/UiContext';
import * as dados from '../../services/dados';
import { nomePublico } from '../../utils/formatar';
import styles from './ProfilePage.module.css';

const FILTROS = [
  ['', 'Todos'],
  ['ALBUM', 'Álbum'],
  ['MUSICA', 'Música'],
  ['ARTISTA', 'Artista'],
];

/**
 * D1 · Meu perfil e D2 · Perfil de outra pessoa (o mesmo layout).
 * Cabeçalho com foto, nome público e números; faixa "Gosto musical" com os gêneros
 * e os favoritos escolhidos por busca; e a grade com as avaliações da pessoa.
 */
export function ProfilePage({ userId, onAbrirCard, navegar, versaoFeed }) {
  const { usuario } = useAuth();
  const { perfil: meuPerfil, totalSeguindo, segue, ehAmigo } = useSocial();
  const { avisar } = useUi();
  const [pessoa, setPessoa] = useState(null);
  const [avaliacoes, setAvaliacoes] = useState([]);
  const [favoritos, setFavoritos] = useState({ artistas: [], obras: [] });
  const [filtro, setFiltro] = useState('');
  const [erro, setErro] = useState('');

  const ehDono = Boolean(usuario && Number(usuario.id) === Number(userId));
  const [rede, setRede] = useState(null);
  // Muda quando eu sigo ou deixo de seguir esta pessoa: recarrega o número de seguidores
  const euSigo = !ehDono && segue(userId);

  useEffect(() => {
    if (!userId) return undefined;
    let ativo = true;
    dados
      .buscarRede(userId)
      .then((r) => ativo && setRede(r))
      .catch(() => ativo && setRede(null));
    return () => {
      ativo = false;
    };
  }, [userId, euSigo]);

  useEffect(() => {
    if (!userId) return undefined;
    let ativo = true;
    setErro('');
    setPessoa(null);

    Promise.all([dados.buscarPerfil(userId), dados.listarAvaliacoesDoAutor(userId)])
      .then(async ([p, lista]) => {
        if (!ativo) return;
        setPessoa(p);
        setAvaliacoes(lista);
        const [artistas, albuns, musicas] = await Promise.all([
          dados.carregarFavoritos(p.artistasFavoritos, 'ARTISTA'),
          dados.carregarFavoritos(p.albunsFavoritos, 'ALBUM'),
          dados.carregarFavoritos(p.musicasFavoritas, 'MUSICA'),
        ]);
        if (ativo) setFavoritos({ artistas, obras: [...albuns, ...musicas] });
      })
      .catch((err) => ativo && setErro(err.status === 404 ? 'Este perfil não existe.' : err.message || 'Não deu para carregar o perfil.'));

    return () => {
      ativo = false;
    };
  }, [userId, versaoFeed]);

  if (erro) {
    return (
      <div className="empty-state">
        <p>{erro}</p>
        <button type="button" className="btn btn-primary" onClick={() => navegar('inicio')}>
          Ir para o início
        </button>
      </div>
    );
  }
  if (!pessoa) return <p className={styles.carregando}>Carregando perfil...</p>;

  const nome = nomePublico(pessoa);
  const generos = ehDono ? meuPerfil?.generos || [] : pessoa.generos || [];
  const username = ehDono ? meuPerfil?.username : pessoa.username;
  const bio = pessoa.bio || (ehDono ? meuPerfil?.bio : '');
  const visiveis = filtro ? avaliacoes.filter((a) => a.obraTipo === filtro) : avaliacoes;
  const semGosto = generos.length === 0 && favoritos.artistas.length === 0 && favoritos.obras.length === 0;
  // Itens de exemplo não existem no banco: sem servidor, os favoritos não viram link
  const podeAbrir = (item) => item.id && !dados.estaEmModoExemplo();

  // RF28: amigos (seguem mutuamente) e amigos em comum no perfil de outra pessoa
  const seguidoresIds = new Set((rede?.seguidores || []).map((u) => Number(u.id)));
  const amigos = (rede?.seguindo || []).filter((u) => seguidoresIds.has(Number(u.id)));
  const amigosEmComum = !ehDono && usuario ? amigos.filter((u) => ehAmigo(u.id)) : [];

  const compartilhar = async () => {
    const link = `${window.location.origin}${window.location.pathname}?pagina=perfil&userId=${pessoa.id}`;
    try {
      await navigator.clipboard.writeText(link);
      avisar('Link do perfil copiado');
    } catch {
      avisar('Não deu para copiar o link.', { tipo: 'erro' });
    }
  };

  return (
    <section className={styles.perfil}>
      <header className={styles.cabecalho}>
        <Avatar nome={nome} foto={ehDono ? meuPerfil?.foto : pessoa.foto} cor={pessoa.cor || '#14532d'} tamanho={128} comIniciais />
        <div className={styles.info}>
          <div className={styles.linhaNome}>
            <h1>{nome}</h1>
            {username && <span className={styles.username}>@{username}</span>}
            <div className={styles.botoes}>
              {ehDono ? (
                <button type="button" className="btn btn-outline" onClick={() => navegar('configuracoes', { secao: 'perfil' })}>
                  Editar perfil
                </button>
              ) : (
                <BotaoSeguir pessoaId={pessoa.id} nome={nome} />
              )}
              <button type="button" className="btn btn-outline" onClick={compartilhar}>
                Compartilhar
              </button>
            </div>
          </div>
          <div className={styles.numeros}>
            <span>
              <strong>{avaliacoes.length}</strong> {avaliacoes.length === 1 ? 'avaliação' : 'avaliações'}
            </span>
            {rede && (
              <button
                type="button"
                className={styles.numeroBotao}
                onClick={() => navegar('conexoes', { userId: pessoa.id, secao: 'seguidores' })}
              >
                <strong>{rede.seguidores.length}</strong> {rede.seguidores.length === 1 ? 'seguidor' : 'seguidores'}
              </button>
            )}
            {(ehDono || rede) && (
              <button
                type="button"
                className={styles.numeroBotao}
                onClick={() => navegar('conexoes', { userId: pessoa.id, secao: 'seguindo' })}
              >
                <strong>{ehDono ? totalSeguindo : rede.seguindo.length + rede.artistas.length}</strong> seguindo
              </button>
            )}
            {rede && (
              <button
                type="button"
                className={styles.numeroBotao}
                onClick={() => navegar('conexoes', { userId: pessoa.id, secao: 'amigos' })}
              >
                <strong>{amigos.length}</strong> {amigos.length === 1 ? 'amigo' : 'amigos'}
              </button>
            )}
            {!ehDono && usuario && rede && amigosEmComum.length > 0 && (
              <button
                type="button"
                className={styles.numeroBotao}
                onClick={() => navegar('conexoes', { userId: pessoa.id, secao: 'comum' })}
              >
                <strong>{amigosEmComum.length}</strong>{' '}
                {amigosEmComum.length === 1 ? 'amigo em comum' : 'amigos em comum'}
              </button>
            )}
          </div>
          {bio && <p className={styles.bio}>{bio}</p>}
        </div>
      </header>

      {semGosto ? (
        ehDono && (
          <div className={`${styles.gosto} ${styles.gostoVazio}`}>
            <p>Mostre do que você gosta: escolha seus artistas, álbuns e músicas favoritos.</p>
            <button type="button" className="btn btn-primary" onClick={() => navegar('configuracoes', { secao: 'gosto' })}>
              Adicionar favoritos
            </button>
          </div>
        )
      ) : (
        <div className={styles.gosto}>
          {generos.length > 0 && (
            <div className={styles.bloco}>
              <h2>Gêneros</h2>
              <div className={styles.generos}>
                {generos.map((g) => (
                  <span key={g} className={styles.genero}>
                    {g}
                  </span>
                ))}
              </div>
            </div>
          )}

          {favoritos.artistas.length > 0 && (
            <div className={styles.bloco}>
              <h2>Artistas favoritos</h2>
              <ul className={styles.fileira}>
                {favoritos.artistas.map((a, i) => (
                  <li key={`${a.id ?? a.titulo}-${i}`}>
                    <Favorito
                      item={a}
                      redondo
                      onAbrir={podeAbrir(a) ? () => navegar('artista', { artistaId: a.id }) : null}
                    />
                  </li>
                ))}
              </ul>
            </div>
          )}

          {favoritos.obras.length > 0 && (
            <div className={styles.bloco}>
              <h2>Álbuns e músicas favoritos</h2>
              <ul className={styles.fileira}>
                {favoritos.obras.map((o, i) => (
                  <li key={`${o.id ?? o.titulo}-${i}`}>
                    <Favorito item={o} onAbrir={podeAbrir(o) ? () => navegar('obra', { obraId: o.id }) : null} />
                  </li>
                ))}
              </ul>
            </div>
          )}

          {ehDono && (
            <button type="button" className={styles.editarGosto} onClick={() => navegar('configuracoes', { secao: 'gosto' })}>
              Editar favoritos
            </button>
          )}
        </div>
      )}

      <div className={styles.abasLinha}>
        <div className={styles.abas}>
          <span className={styles.abaAtiva}>Avaliações</span>
        </div>
        <div className={styles.filtros} role="group" aria-label="Filtrar por tipo">
          {FILTROS.map(([valor, rotulo]) => (
            <button
              key={rotulo}
              type="button"
              aria-pressed={filtro === valor}
              className={`${styles.filtro} ${filtro === valor ? styles.filtroAtivo : ''}`}
              onClick={() => setFiltro(valor)}
            >
              {rotulo}
            </button>
          ))}
        </div>
      </div>

      {visiveis.length === 0 ? (
        <div className="empty-state">
          {ehDono ? (
            <>
              <p>Você ainda não avaliou nada.</p>
              <button type="button" className="btn btn-primary" onClick={() => navegar('criar')}>
                Fazer a primeira avaliação
              </button>
            </>
          ) : (
            <p>{filtro ? 'Nenhuma avaliação desse tipo.' : `${nome} ainda não publicou avaliações.`}</p>
          )}
        </div>
      ) : (
        <MasonryGrid>
          {visiveis.map((av) => (
            <ReviewCard key={av.id} avaliacao={av} onAbrir={(a, opcoes) => onAbrirCard(a, { ...opcoes, lista: visiveis })} />
          ))}
        </MasonryGrid>
      )}
    </section>
  );
}

/** Um favorito em destaque: foto redonda (artista) ou capa quadrada (álbum e música). */
function Favorito({ item, redondo = false, onAbrir }) {
  const conteudo = (
    <>
      <Capa url={item.capaUrl} cor={item.cor || '#2e4a3b'} redonda={redondo} className={redondo ? styles.fotoArtista : styles.capaObra} />
      <span className={styles.favoritoNome}>{item.titulo}</span>
      {!redondo && item.artistaNome && <span className={styles.favoritoApoio}>{item.artistaNome}</span>}
    </>
  );
  const classe = `${styles.favorito} ${redondo ? styles.favoritoRedondo : ''}`;
  return onAbrir ? (
    <button type="button" className={classe} onClick={onAbrir}>
      {conteudo}
    </button>
  ) : (
    <div className={classe}>{conteudo}</div>
  );
}
