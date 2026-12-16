import { MessageSquare, ThumbsDown, ThumbsUp } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocial } from '../../context/SocialContext';
import { useUi } from '../../context/UiContext';
import { Avatar } from '../Avatar/Avatar';
import { Capa } from '../Capa/Capa';
import { Estrelas } from '../Estrelas/Estrelas';
import { TagAmigo } from '../TagAmigo/TagAmigo';
import styles from './ReviewCard.module.css';

/**
 * 5.3 · Card de avaliação, a peça central da grade.
 * De cima para baixo: capa com selo do tipo, obra, artista, nota, texto (até 5 linhas),
 * autor (com a tag Amigo) e as ações like (Útil), dislike (Não útil) e comentários.
 *
 * Props:
 * - avaliacao: dados da avaliação
 * - onAbrir(avaliacao, { comentarios }): abre o card aberto (C1)
 * - onIrParaAutor(autorId): leva ao perfil do autor (opcional)
 * - esconderObra: esconde o nome da obra (usado dentro do perfil do artista e da obra)
 * - previa: card só para mostrar (prévia em Criar avaliação), sem cliques
 */
export function ReviewCard({ avaliacao, onAbrir, onIrParaAutor, esconderObra = false, previa = false }) {
  const { exigirLogin } = useAuth();
  const { votoDe, votar, contagens, ehAmigo } = useSocial();
  const { avisar } = useUi();

  const voto = votoDe(avaliacao);
  const numeros = contagens(avaliacao);
  const amigo = ehAmigo(avaliacao.autorId);

  const abrir = (opcoes = {}) => !previa && onAbrir?.(avaliacao, opcoes);

  const handleVoto = (e, grupo, valor) => {
    e.stopPropagation();
    if (previa) return;
    exigirLogin(
      () => votar(avaliacao, grupo, valor).catch((err) => avisar(err.message || 'Não deu para votar agora.', { tipo: 'erro' })),
      'votar',
    );
  };

  const handleAutor = (e) => {
    if (!onIrParaAutor || previa) return;
    e.stopPropagation();
    onIrParaAutor(avaliacao.autorId);
  };

  return (
    <article className={`${styles.card} ${previa ? styles.previa : ''}`}>
      <button
        type="button"
        className={styles.areaAbrir}
        onClick={() => abrir()}
        aria-label={`Abrir avaliação de ${avaliacao.obraTitulo} por ${avaliacao.autorNome}`}
        tabIndex={previa ? -1 : 0}
      >
        <Capa url={avaliacao.obraCapaUrl} cor={avaliacao.obraCor} tipo={avaliacao.obraTipo} alt="" />
      </button>

      <div className={styles.corpo}>
        <div className={styles.textoClicavel} onClick={() => abrir()}>
          {!esconderObra && <h3 className={styles.obra}>{avaliacao.obraTitulo}</h3>}
          <p className={styles.artista}>{avaliacao.artistaNome}</p>
          <Estrelas nota={avaliacao.nota} tamanho={12} />
          <p className={styles.texto}>{avaliacao.texto}</p>
        </div>

        <div className={styles.autor}>
          <button
            type="button"
            className={styles.autorBotao}
            onClick={handleAutor}
            disabled={!onIrParaAutor || previa}
          >
            <Avatar nome={avaliacao.autorNome} foto={avaliacao.autorFoto} tamanho={20} />
            <span className={styles.autorNome}>{avaliacao.autorNome}</span>
          </button>
          {amigo && <TagAmigo />}
        </div>

        <div className={styles.acoes}>
          <button
            type="button"
            className={`${styles.acao} ${voto.util === 'util' ? styles.ativo : ''}`}
            onClick={(e) => handleVoto(e, 'util', 'util')}
            aria-pressed={voto.util === 'util'}
            aria-label={`Útil, ${numeros.util} votos`}
          >
            <ThumbsUp size={11} strokeWidth={2.4} aria-hidden="true" /> {numeros.util}
          </button>
          <button
            type="button"
            className={`${styles.acao} ${voto.util === 'naoUtil' ? styles.ativo : ''}`}
            onClick={(e) => handleVoto(e, 'util', 'naoUtil')}
            aria-pressed={voto.util === 'naoUtil'}
            aria-label={`Não útil, ${numeros.naoUtil} votos`}
          >
            <ThumbsDown size={11} strokeWidth={2.4} aria-hidden="true" /> {numeros.naoUtil}
          </button>
          <button
            type="button"
            className={styles.acao}
            onClick={(e) => {
              e.stopPropagation();
              abrir({ comentarios: true });
            }}
            aria-label={`Comentários, ${numeros.comentarios}`}
          >
            <MessageSquare size={11} strokeWidth={2.4} aria-hidden="true" /> {numeros.comentarios}
          </button>
        </div>
      </div>
    </article>
  );
}
