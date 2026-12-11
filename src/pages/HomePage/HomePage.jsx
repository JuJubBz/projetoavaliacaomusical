import { nomePublico } from '../../utils/formatar';
import { Headphones, Lock, Star, Users } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Avatar } from '../../components/Avatar/Avatar';
import { BotaoSeguir } from '../../components/BotaoSeguir/BotaoSeguir';
import { MasonryGrid } from '../../components/MasonryGrid/MasonryGrid';
import { ReviewCard } from '../../components/ReviewCard/ReviewCard';
import { useAuth } from '../../context/AuthContext';
import { useSocial } from '../../context/SocialContext';
import * as dados from '../../services/dados';
import styles from './HomePage.module.css';

const LIMITE_VISITANTE = 20;
const LOTE = 20;
const SETE_DIAS = 7 * 24 * 60 * 60 * 1000;

const pontuacao = (a) => (a.util || 0) + (a.concordo || 0);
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
 * e rolagem que carrega 20 cards por vez.
 */
export function HomePage({ onAbrirCard, onIrParaAutor, navegar, versaoFeed }) {
  const { usuario, estaLogado, exigirLogin } = useAuth();
  const { perfil, ehAmigo, segue } = useSocial();
  const [avaliacoes, setAvaliacoes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [aba, setAba] = useState('destaque');
  const [quantidade, setQuantidade] = useState(LOTE);
  const sentinela = useRef(null);

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    setErro('');
    dados
      .listarAvaliacoes()
      .then((lista) => ativo && setAvaliacoes(lista))
      .catch((err) => ativo && setErro(err.message || 'Não deu para carregar as avaliações.'))
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
    };
  }, [versaoFeed]);

  // Ao trocar de aba ou entrar/sair, volta ao primeiro lote
  useEffect(() => setQuantidade(LOTE), [aba, estaLogado]);

  const { deAmigos, outras } = useMemo(() => {
    if (aba === 'recentes') return { deAmigos: [], outras: [...avaliacoes].sort(maisRecente) };
    if (!estaLogado) return { deAmigos: [], outras: ordenarEmAlta(avaliacoes) };

    // Para você: primeiro amigos, depois quem a pessoa segue e os gêneros que ela marcou
    const meus = (a) => Number(a.autorId) === Number(usuario.id);
    const generos = perfil?.generos || [];
    const peso = (a) => (segue(a.autorId) ? 1000 : 0) + (generos.includes(a.obraGenero) ? 500 : 0) + pontuacao(a);
    const amigos = avaliacoes.filter((a) => ehAmigo(a.autorId)).sort(maisRecente);
    const resto = avaliacoes.filter((a) => !ehAmigo(a.autorId) && !meus(a)).sort((a, b) => peso(b) - peso(a));
    return { deAmigos: amigos, outras: [...resto, ...avaliacoes.filter(meus)] };
  }, [aba, avaliacoes, estaLogado, usuario, perfil, ehAmigo, segue]);

  const todas = [...deAmigos, ...outras];
  const limite = estaLogado ? quantidade : LIMITE_VISITANTE;
  const visiveis = todas.slice(0, limite);
  const temMais = estaLogado && quantidade < todas.length;

  // Rolagem infinita: carrega o próximo lote quando o fim da grade aparece na tela
  useEffect(() => {
    if (!temMais || !sentinela.current) return undefined;
    const observador = new IntersectionObserver(
      ([entrada]) => entrada.isIntersecting && setQuantidade((q) => q + LOTE),
      { rootMargin: '400px' },
    );
    observador.observe(sentinela.current);
    return () => observador.disconnect();
  }, [temMais, visiveis.length]);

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

          {estaLogado && !temMais && todas.length > LOTE && (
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
                <Avatar nome={nome} cor={u.cor || '#14532d'} tamanho={40} comIniciais />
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
