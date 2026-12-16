import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Share,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocial } from '../../context/SocialContext';
import { useUi } from '../../context/UiContext';
import * as dados from '../../services/dados';
import { dataCompleta, tempoRelativo } from '../../utils/formatar';
import { Avatar } from '../Avatar/Avatar';
import { BotaoSeguir } from '../BotaoSeguir/BotaoSeguir';
import { Capa } from '../Capa/Capa';
import { Estrelas } from '../Estrelas/Estrelas';
import { MasonryGrid } from '../MasonryGrid/MasonryGrid';
import { ReviewCard } from '../ReviewCard/ReviewCard';
import { TagAmigo } from '../TagAmigo/TagAmigo';
import { Comentarios } from './Comentarios';
import { Player } from './Player';
import styles from './CardModal.module.css';

/**
 * C1 · Card aberto. Popup de até 1100 px no computador e tela inteira no celular.
 * Esquerda: capa e player do trecho. Direita: obra, autor, nota, texto, votos,
 * "Avaliar esta obra também" e comentários. Embaixo: mais avaliações da mesma obra.
 * Setas (e ← →) passam para o card anterior/próximo da grade de onde a pessoa veio.
 */
export function CardModal({
  avaliacao,
  saindo = false,
  focarComentarios = false,
  anterior,
  proxima,
  onNavegarCard,
  onFechar,
  onIrParaAutor,
  onIrParaArtista,
  onIrParaObra,
  onAvaliarTambem,
  onEditar,
  onExcluida,
}) {
  const { usuario, exigirLogin } = useAuth();
  const { votoDe, votar, contagens, ehAmigo } = useSocial();
  const { avisar, confirmar } = useUi();
  const [relacionadas, setRelacionadas] = useState([]);
  const [menuDono, setMenuDono] = useState(false);
  const janela = useRef(null);
  const secaoComentarios = useRef(null);

  // Fecha com Esc, setas trocam de card e a página de trás não rola
  useEffect(() => {
    if (!avaliacao) return undefined;
    const teclas = (e) => {
      const digitando = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
      if (e.key === 'Escape') onFechar();
      if (digitando) return;
      if (e.key === 'ArrowLeft' && anterior) onNavegarCard(anterior);
      if (e.key === 'ArrowRight' && proxima) onNavegarCard(proxima);
    };
    document.addEventListener('keydown', teclas);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', teclas);
      document.body.style.overflow = '';
    };
  }, [avaliacao, anterior, proxima, onFechar, onNavegarCard]);

  // Ao trocar de card: volta ao topo (ou desce até os comentários) e busca as outras avaliações da obra
  useEffect(() => {
    if (!avaliacao) return undefined;
    setMenuDono(false);
    if (focarComentarios) {
      setTimeout(() => secaoComentarios.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    } else if (janela.current) {
      janela.current.scrollTop = 0;
    }

    let ativo = true;
    dados
      .listarAvaliacoesDaObra(avaliacao.obraId)
      .then((lista) => ativo && setRelacionadas(lista.filter((a) => a.id !== avaliacao.id).slice(0, 8)))
      .catch(() => ativo && setRelacionadas([]));
    return () => {
      ativo = false;
    };
  }, [avaliacao, focarComentarios]);

  if (!avaliacao) return null;

  const voto = votoDe(avaliacao);
  const numeros = contagens(avaliacao);
  const ehDono = usuario && Number(usuario.id) === Number(avaliacao.autorId);
  const amigo = ehAmigo(avaliacao.autorId);

  const votarEm = (grupo, valor) =>
    exigirLogin(
      () => votar(avaliacao, grupo, valor).catch((err) => avisar(err.message || 'Não deu para votar agora.', { tipo: 'erro' })),
      'votar',
    );

  const compartilhar = async () => {
    const link = `${window.location.origin}${window.location.pathname}?card=${avaliacao.id}`;
    try {
      if (navigator.share && window.matchMedia('(max-width: 767px)').matches) {
        await navigator.share({ title: `${avaliacao.obraTitulo} no RiffReview`, url: link });
        return;
      }
      await navigator.clipboard.writeText(link);
      avisar('Link copiado');
    } catch {
      avisar('Não deu para copiar o link.', { tipo: 'erro' });
    }
  };

  const excluir = async () => {
    setMenuDono(false);
    const ok = await confirmar({
      titulo: 'Excluir avaliação?',
      texto: 'Ela some do seu perfil e do Início, junto com os comentários. Não dá para desfazer.',
      textoAcao: 'Excluir',
      perigo: true,
    });
    if (!ok) return;
    try {
      await dados.excluirAvaliacao(avaliacao, usuario);
      avisar('Avaliação excluída');
      onExcluida(avaliacao);
    } catch (err) {
      avisar(err.message || 'Não deu para excluir agora.', { tipo: 'erro' });
    }
  };

  const botaoVoto = (grupo, valor, Icone, rotulo, quantidade, mostrarRotulo = true) => {
    const ativo = voto[grupo] === valor;
    return (
      <button
        type="button"
        className={`${styles.voto} ${ativo ? styles.votoAtivo : ''}`}
        onClick={() => votarEm(grupo, valor)}
        aria-pressed={ativo}
        aria-label={`${rotulo}, ${quantidade}`}
        title={rotulo}
      >
        <Icone size={15} strokeWidth={2.2} aria-hidden="true" />
        {mostrarRotulo && <span>{rotulo}</span>} {quantidade}
      </button>
    );
  };

  return (
    <div
      className={`${styles.fundo} ${saindo ? styles.saindo : ''}`}
      onMouseDown={(e) => e.target === e.currentTarget && onFechar()}
    >
      {anterior && (
        <button
          type="button"
          className={`${styles.seta} ${styles.setaEsquerda}`}
          onClick={() => onNavegarCard(anterior)}
          aria-label="Avaliação anterior"
        >
          <ChevronLeft size={22} />
        </button>
      )}

      <div
        ref={janela}
        className={styles.janela}
        role="dialog"
        aria-modal="true"
        aria-label={`Avaliação de ${avaliacao.obraTitulo} por ${avaliacao.autorNome}`}
      >
        {/* Celular: barra com voltar */}
        <div className={styles.topoCelular}>
          <button type="button" className={styles.iconeBotao} onClick={onFechar} aria-label="Voltar">
            <ArrowLeft size={22} />
          </button>
          <span>Avaliação</span>
          <button type="button" className={styles.iconeBotao} onClick={compartilhar} aria-label="Compartilhar">
            <Share size={20} />
          </button>
        </div>

        <button type="button" className={styles.fechar} onClick={onFechar} aria-label="Fechar">
          <X size={20} />
        </button>

        {/* key: ao passar para outro card (setas), o conteúdo troca com um esmaecer */}
        <div key={avaliacao.id} className={styles.principal}>
          <div className={styles.colunaCapa}>
            <Capa url={avaliacao.obraCapaUrl} cor={avaliacao.obraCor} alt={`Capa de ${avaliacao.obraTitulo}`} className={styles.capa} />
            {/* O trecho de 30 s só faz sentido para música; álbum e artista mostram só a capa */}
            {avaliacao.obraTipo === 'MUSICA' && (
              <Player url={avaliacao.obraTrechoAudioUrl} faixa={avaliacao.obraFaixa || avaliacao.obraTitulo} artista={avaliacao.artistaNome} />
            )}
          </div>

          <div className={styles.colunaTexto}>
            <span className={styles.tipo}>{avaliacao.obraTipo === 'MUSICA' ? 'MÚSICA' : avaliacao.obraTipo === 'ARTISTA' ? 'ARTISTA' : 'ÁLBUM'}</span>
            <h2 className={styles.titulo}>
              <button type="button" className={styles.semEstilo} onClick={() => onIrParaObra(avaliacao.obraId)}>
                {avaliacao.obraTitulo}
              </button>
            </h2>
            <button type="button" className={styles.artista} onClick={() => onIrParaArtista(avaliacao.artistaId)}>
              {avaliacao.artistaNome}
            </button>

            <div className={styles.autor}>
              <button type="button" className={styles.semEstilo} onClick={() => onIrParaAutor(avaliacao.autorId)}>
                <Avatar nome={avaliacao.autorNome} foto={avaliacao.autorFoto} tamanho={36} />
              </button>
              <div className={styles.autorInfo}>
                <div className={styles.autorLinha}>
                  <button type="button" className={styles.nomeLink} onClick={() => onIrParaAutor(avaliacao.autorId)}>
                    {avaliacao.autorNome}
                  </button>
                  {amigo && <TagAmigo />}
                </div>
                <span className={styles.quando} title={dataCompleta(avaliacao.criadoEm)}>
                  {tempoRelativo(avaliacao.criadoEm)}
                  {avaliacao.editadaEm && ' · editada'}
                </span>
              </div>
              {!ehDono && <BotaoSeguir pessoaId={avaliacao.autorId} nome={avaliacao.autorNome} compacto />}
            </div>

            <Estrelas nota={avaliacao.nota} tamanho={22} />
            <p className={styles.texto}>{avaliacao.texto}</p>

            <div className={styles.votos}>
              {botaoVoto('util', 'util', ThumbsUp, 'Útil', numeros.util)}
              {botaoVoto('util', 'naoUtil', ThumbsDown, 'Não útil', numeros.naoUtil, false)}
              {botaoVoto('concordo', 'concordo', Check, 'Concordo', numeros.concordo)}
              {botaoVoto('concordo', 'discordo', X, 'Discordo', numeros.discordo, false)}
              <button type="button" className={styles.voto} onClick={compartilhar} aria-label="Compartilhar" title="Compartilhar">
                <Share size={15} />
              </button>
              {ehDono && (
                <div className={styles.menuEnvoltorio}>
                  <button
                    type="button"
                    className={styles.voto}
                    onClick={() => setMenuDono((v) => !v)}
                    aria-haspopup="menu"
                    aria-expanded={menuDono}
                    aria-label="Mais opções"
                  >
                    <MoreHorizontal size={15} />
                  </button>
                  {menuDono && (
                    <div className={styles.menu} role="menu">
                      <button type="button" role="menuitem" onClick={() => onEditar(avaliacao)}>
                        Editar avaliação
                      </button>
                      <button type="button" role="menuitem" className={styles.menuPerigo} onClick={excluir}>
                        Excluir avaliação
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {!ehDono && (
              <button type="button" className={`btn btn-outline ${styles.avaliarTambem}`} onClick={() => onAvaliarTambem(avaliacao)}>
                Avaliar esta obra também
              </button>
            )}

            <Comentarios ref={secaoComentarios} avaliacao={avaliacao} onIrParaAutor={onIrParaAutor} />
          </div>
        </div>

        {relacionadas.length > 0 && (
          <div className={styles.mais}>
            <div className={styles.maisTopo}>
              <h3>Mais avaliações de {avaliacao.obraTitulo}</h3>
              <button type="button" className={styles.linkVerde} onClick={() => onIrParaObra(avaliacao.obraId)}>
                Ver todas
              </button>
            </div>
            <MasonryGrid colunasMax={4}>
              {relacionadas.map((a) => (
                <ReviewCard key={a.id} avaliacao={a} onAbrir={(av, opcoes) => onNavegarCard(av, opcoes)} onIrParaAutor={onIrParaAutor} />
              ))}
            </MasonryGrid>
          </div>
        )}
      </div>

      {proxima && (
        <button
          type="button"
          className={`${styles.seta} ${styles.setaDireita}`}
          onClick={() => onNavegarCard(proxima)}
          aria-label="Próxima avaliação"
        >
          <ChevronRight size={22} />
        </button>
      )}
    </div>
  );
}
