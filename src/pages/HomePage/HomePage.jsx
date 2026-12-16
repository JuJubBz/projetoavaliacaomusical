import { nomePublico } from '../../utils/formatar';
import { Headphones, Lock, Star, Users } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Avatar } from '../../components/Avatar/Avatar';
import { BotaoSeguir } from '../../components/BotaoSeguir/BotaoSeguir';
import { MasonryGrid } from '../../components/MasonryGrid/MasonryGrid';
import { ReviewCard } from '../../components/ReviewCard/ReviewCard';
import { useAuth } from '../../context/AuthContext';
import { useSocial } from '../../context/SocialContext';
import * as dados from '../../services/dados';
import styles from './HomePage.module.css';

const LIMITE_VISITANTE = 20;
const SETE_DIAS = 7 * 24 * 60 * 60 * 1000;

// Saldo de likes menos dislikes
const pontuacao = (a) => (a.util || 0) - (a.naoUtil || 0);
const maisRecente = (a, b) => new Date(b.criadoEm || 0) - new Date(a.criadoEm || 0);

/** "Em alta": mais votadas como úteis nos últimos 7 dias; as mais antigas vêm depois. */
function ordenarEmAlta(lista) {
  const limite = Date.now() - SETE_DIAS;
  const recente = (a) => !a.criadoEm || new Date(a.criadoEm).getTime() >= limite;
  return [...lista].sort((a, b) => Number(recente(b)) - Number(recente(a)) || pontuacao(b) - pontuacao(a));
}

const DESTAQUES = [
  { Icone: Star, texto: 'Avalie de 1 a 5 estrelas' },
  { Icone: Headphones, texto: 'Ouça um trecho em cada card' },
  { Icone: Users, texto: 'Siga amigos e artistas' },
];

const CORES_HERO = ['#8b3a12', '#9a7a12', '#2b4a6e', '#3b1f4a'];

/**
 * B1 · Início.
 * Visitante: faixa de apresentação, 3 destaques, abas Em alta / Recentes e até 20 cards,
 * seguidos do bloco "Crie uma conta para ver mais avaliações".
 * Logado: barra "O que você está ouvindo?", abas Para você / Recentes (amigos primeiro)
 * e rolagem que busca a próxima página (20 cards) no servidor quando o fim da grade aparece.
 * Cada página é ordenada ao chegar e vai para o fim da grade, então os cards já vistos não mudam de lugar.
 */
export function HomePage({ onAbrirCard, onIrParaAutor, navegar, versaoFeed }) {
  const { usuario, estaLogado, exigirLogin } = useAuth();
  const { perfil, ehAmigo, segue } = useSocial();
  const [lotes, setLotes] = useState([]);
  const [temProxima, setTemProxima] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [carregandoMais, setCarregandoMais] = useState(false);
  const [erro, setErro] = useState('');
  const [erroMais, setErroMais] = useState('');
  const [aba, setAba] = useState('destaque');
  const sentinela = useRef(null);
  // Qual carga está valendo: trocar de aba durante um pedido descarta a resposta antiga
  const carga = useRef({ geracao: 0, pagina: 0, ocupado: false });

  // Visitante em "Em alta" recebe as mais votadas; o resto vem das mais recentes
  const ordemServidor = !estaLogado && aba === 'destaque' ? 'mais_votadas' : 'recentes';

  useEffect(() => {
    const geracao = carga.current.geracao + 1;
    carga.current = { geracao, pagina: 0, ocupado: true };
    setCarregando(true);
    setErro('');
    setErroMais('');
    dados
      .listarAvaliacoesPagina({ ordem: ordemServidor }, 0)
      .then((resultado) => {
        if (carga.current.geracao !== geracao) return;
        setLotes([resultado.itens || []]);
        setTemProxima(Boolean(resultado.temProxima));
      })
      .catch((err) => carga.current.geracao === geracao && setErro(err.message || 'Não deu para carregar as avaliações.'))
      .finally(() => {
        if (carga.current.geracao !== geracao) return;
        carga.current.ocupado = false;
        setCarregando(false);
      });
  }, [versaoFeed, ordemServidor]);

  const carregarMais = useCallback(async () => {
    const atual = carga.current;
    if (atual.ocupado) return;
    atual.ocupado = true;
    const { geracao } = atual;
    const proxima = atual.pagina + 1;
    setCarregandoMais(true);
    setErroMais('');
    try {
      const resultado = await dados.listarAvaliacoesPagina({ ordem: ordemServidor }, proxima);
      if (carga.current.geracao !== geracao) return;
      carga.current.pagina = proxima;
      setLotes((anteriores) => [...anteriores, resultado.itens || []]);
      setTemProxima(Boolean(resultado.temProxima));
    } catch (err) {
      if (carga.current.geracao === geracao) setErroMais(err.message || 'Não deu para carregar mais avaliações.');
    } finally {
      if (carga.current.geracao === geracao) {
        carga.current.ocupado = false;
        setCarregandoMais(false);
      }
    }
  }, [ordemServidor]);

  const { deAmigos, outras } = useMemo(() => {
    // Uma avaliação nova publicada entre duas páginas empurra a lista e pode repetir um card
    const vistos = new Set();
    const semRepetir = lotes.map((lote) =>
      lote.filter((a) => {
        const chave = `${a.exemplo ? 'ex' : 'api'}-${a.id}`;
        if (vistos.has(chave)) return false;
        vistos.add(chave);
        return true;
      }),
    );

    if (aba === 'recentes') return { deAmigos: [], outras: semRepetir.flatMap((lote) => [...lote].sort(maisRecente)) };
    if (!estaLogado) return { deAmigos: [], outras: semRepetir.flatMap(ordenarEmAlta) };

    // Para você: primeiro amigos, depois quem a pessoa segue e os gêneros que ela marcou
    const meus = (a) => Number(a.autorId) === Number(usuario.id);
    const generos = perfil?.generos || [];
    const peso = (a) =>
      (ehAmigo(a.autorId) ? 2000 : 0) + (segue(a.autorId) ? 1000 : 0) + (generos.includes(a.obraGenero) ? 500 : 0) + pontuacao(a);
    const ordenarLote = (lote) => [
      ...lote.filter((a) => !meus(a)).sort((a, b) => peso(b) - peso(a)),
      ...lote.filter(meus),
    ];
    // A seção "De amigos" usa só a primeira página; nas seguintes, amigos vêm primeiro dentro da página
    const [primeiro = [], ...resto] = semRepetir;
    const amigos = primeiro.filter((a) => ehAmigo(a.autorId)).sort(maisRecente);
    return {
      deAmigos: amigos,
      outras: [...ordenarLote(primeiro.filter((a) => !ehAmigo(a.autorId))), ...resto.flatMap(ordenarLote)],
    };
  }, [aba, lotes, estaLogado, usuario, perfil, ehAmigo, segue]);

  const todas = [...deAmigos, ...outras];
  const visiveis = estaLogado ? todas : todas.slice(0, LIMITE_VISITANTE);
  const temMais = estaLogado && temProxima;

  // Rolagem infinita: busca a próxima página quando o fim da grade aparece na tela
  useEffect(() => {
    if (!temMais || erroMais || !sentinela.current) return undefined;
    const observador = new IntersectionObserver(([entrada]) => entrada.isIntersecting && carregarMais(), {
      rootMargin: '400px',
    });
    observador.observe(sentinela.current);
    return () => observador.disconnect();
  }, [temMais, erroMais, visiveis.length, carregarMais]);

  const avaliar = () => exigirLogin(() => navegar('criar'), 'avaliar');

  const grade = (lista) => (
    <MasonryGrid>
      {lista.map((av) => (
        <ReviewCard
          key={`${av.exemplo ? 'ex' : 'api'}-${av.id}`}
          avaliacao={av}
          onAbrir={(a, opcoes) => onAbrirCard(a, { ...opcoes, lista: visiveis })}
          onIrParaAutor={onIrParaAutor}
        />
      ))}
    </MasonryGrid>
  );

  const amigosVisiveis = visiveis.filter((a) => deAmigos.includes(a));
  const outrasVisiveis = visiveis.filter((a) => !deAmigos.includes(a));

  return (
    <section className={styles.inicio}>
      {estaLogado ? (
        <div className={styles.barraAvaliar}>
          <Avatar nome={nomePublico(usuario)} foto={perfil?.foto} tamanho={36} />
          <button type="button" className={styles.barraTexto} onClick={avaliar}>
            O que você está ouvindo? Avalie agora
          </button>
          <button type="button" className="btn btn-primary" onClick={avaliar}>
            Avaliar
          </button>
        </div>
      ) : (
        <>
          <div className={styles.hero}>
            <div className={styles.heroTexto}>
              <h1>O que a galera anda ouvindo, e o que achou</h1>
              <p>
                Leia avaliações de álbuns, músicas e artistas escritas por quem ouviu. Crie uma conta para publicar
                as suas e votar nas dos outros.
              </p>
              <div className={styles.heroBotoes}>
                <button type="button" className="btn btn-primary" onClick={() => navegar('cadastro')}>
                  Criar conta grátis
                </button>
                <button type="button" className={`btn ${styles.botaoBranco}`} onClick={() => navegar('explorar')}>
                  Explorar avaliações
                </button>
              </div>
            </div>
            <div className={styles.heroCapas} aria-hidden="true">
              {CORES_HERO.map((cor, i) => (
                <span key={cor} style={{ backgroundColor: cor, '--giro': `${[-8, -3, 3, 8][i]}deg` }} />
              ))}
            </div>
          </div>

          <ul className={styles.destaques}>
            {DESTAQUES.map(({ Icone, texto }) => (
              <li key={texto}>
                <span className={styles.destaqueIcone}>
                  <Icone size={18} aria-hidden="true" />
                </span>
                {texto}
              </li>
            ))}
          </ul>
        </>
      )}

      <div className={styles.linhaAbas}>
        <div className={styles.abas} role="tablist" aria-label="Ordem das avaliações">
          {[
            ['destaque', estaLogado ? 'Para você' : 'Em alta'],
            ['recentes', 'Recentes'],
          ].map(([valor, rotulo]) => (
            <button
              key={valor}
              type="button"
              role="tab"
              aria-selected={aba === valor}
              className={`${styles.aba} ${aba === valor ? styles.abaAtiva : ''}`}
              onClick={() => setAba(valor)}
            >
              {rotulo}
            </button>
          ))}
        </div>
        {!estaLogado && aba === 'destaque' && (
          <span className={styles.legendaAba}>Mais votadas como úteis nos últimos 7 dias</span>
        )}
      </div>

      {carregando && <GradeCarregando />}
      {erro && (
        <div className="empty-state">
          <p>{erro}</p>
          <button type="button" className="btn btn-outline" onClick={() => navegar('inicio')}>
            Tentar de novo
          </button>
        </div>
      )}

      {!carregando && !erro && todas.length === 0 && (
        <SemAvaliacoes estaLogado={estaLogado} onAvaliar={avaliar} onIrParaAutor={onIrParaAutor} />
      )}

      {!carregando && !erro && todas.length > 0 && (
        <>
          {amigosVisiveis.length > 0 && (
            <>
              <h2 className={styles.rotuloSecao}>De amigos</h2>
              {grade(amigosVisiveis)}
              {outrasVisiveis.length > 0 && <h2 className={styles.rotuloSecao}>Mais para você</h2>}
            </>
          )}
          {estaLogado && aba === 'destaque' && amigosVisiveis.length === 0 && (
            <SugestoesDePerfis onIrParaAutor={onIrParaAutor} />
          )}
          {grade(outrasVisiveis)}

          {temMais && <div ref={sentinela} className={styles.sentinela} aria-hidden="true" />}
          {carregandoMais && <p className={styles.fim}>Carregando mais avaliações...</p>}
          {erroMais && (
            <div className={styles.fim}>
              <p>{erroMais}</p>
              <button type="button" className="btn btn-outline" onClick={carregarMais}>
                Tentar de novo
              </button>
            </div>
          )}

          {!estaLogado && (
            <div className={styles.bloqueio}>
              <span className={styles.bloqueioIcone}>
                <Lock size={20} aria-hidden="true" />
              </span>
              <h2>Crie uma conta para ver mais avaliações</h2>
              <div className={styles.heroBotoes}>
                <button type="button" className="btn btn-primary" onClick={() => navegar('cadastro')}>
                  Criar conta
                </button>
                <button type="button" className="btn btn-outline" onClick={() => navegar('entrar')}>
                  Entrar
                </button>
              </div>
            </div>
          )}

          {estaLogado && !temMais && lotes.length > 1 && (
            <p className={styles.fim}>Você viu todas as avaliações por enquanto.</p>
          )}
        </>
      )}
    </section>
  );
}

function GradeCarregando() {
  const alturas = [260, 320, 280, 340, 300, 270, 330, 290, 310, 280];
  return (
    <MasonryGrid>
      {alturas.map((h, i) => (
        <div key={i} className={styles.esqueleto} style={{ height: h }} aria-hidden="true" />
      ))}
    </MasonryGrid>
  );
}

/**
 * Perfis sugeridos (B1, sem amigos ainda). Só pessoas que já têm conta no RiffReview:
 * vem da tabela usuarios (GET /api/usuarios), tirando você e quem você já segue.
 */
function SugestoesDePerfis({ onIrParaAutor, limite = 5 }) {
  const { usuario } = useAuth();
  const { segue } = useSocial();
  const [cadastrados, setCadastrados] = useState([]);

  useEffect(() => {
    let ativo = true;
    dados
      .listarUsuariosCadastrados()
      .then((lista) => ativo && setCadastrados(lista || []))
      .catch(() => ativo && setCadastrados([]));
    return () => {
      ativo = false;
    };
  }, []);

  const sugeridos = cadastrados.filter((u) => Number(u.id) !== Number(usuario?.id) && !segue(u.id)).slice(0, limite);
  if (sugeridos.length === 0) return null;

  return (
    <div className={styles.sugestoes}>
      <h2 className={styles.sugestoesTitulo}>Siga pessoas e artistas para personalizar seu feed</h2>
      <ul className={styles.sugestoesLista}>
        {sugeridos.map((u) => {
          const nome = nomePublico(u);
          return (
            <li key={u.id}>
              <button type="button" className={styles.sugestaoPessoa} onClick={() => onIrParaAutor?.(u.id)}>
                <Avatar nome={nome} foto={u.foto} cor={u.cor || '#14532d'} tamanho={40} comIniciais />
                <span>
                  <strong>{nome}</strong>
                  {u.bio && <small>{u.bio}</small>}
                </span>
              </button>
              <BotaoSeguir pessoaId={u.id} nome={nome} compacto />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function SemAvaliacoes({ estaLogado, onAvaliar, onIrParaAutor }) {
  return (
    <div className="empty-state">
      <h2>Ainda não tem avaliações por aqui</h2>
      <p>Seja a primeira pessoa a contar o que achou de um disco.</p>
      <button type="button" className="btn btn-primary" onClick={onAvaliar}>
        Avaliar agora
      </button>
      {estaLogado && <SugestoesDePerfis onIrParaAutor={onIrParaAutor} />}
    </div>
  );
}
