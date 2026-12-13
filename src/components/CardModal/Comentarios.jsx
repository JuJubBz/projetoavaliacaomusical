import { ChevronDown, Heart, MoreHorizontal } from 'lucide-react';
import { forwardRef, useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocial } from '../../context/SocialContext';
import { useUi } from '../../context/UiContext';
import { nomePublico, tempoRelativo } from '../../utils/formatar';
import { Avatar } from '../Avatar/Avatar';
import { TagAmigo, TagAutor } from '../TagAmigo/TagAmigo';
import styles from './CardModal.module.css';

const POR_PAGINA = 10;
const LIMITE_TEXTO = 500;

/** Campo de escrever: usado para comentário novo, resposta e edição. */
function CaixaTexto({ inicial = '', rotulo, textoBotao, onEnviar, onCancelar, autoFocus = false, avatar }) {
  const [texto, setTexto] = useState(inicial);
  const [enviando, setEnviando] = useState(false);
  const vazio = texto.trim().length === 0;

  // onEnviar pode devolver uma Promise; se ela terminar em false (deu erro), o texto fica na caixa
  const enviar = async (e) => {
    e.preventDefault();
    if (vazio || enviando) return;
    setEnviando(true);
    const ok = await onEnviar(texto.trim());
    setEnviando(false);
    if (ok !== false) setTexto('');
  };

  return (
    <form className={styles.caixa} onSubmit={enviar}>
      {avatar}
      <input
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder={rotulo}
        aria-label={rotulo}
        maxLength={LIMITE_TEXTO}
        autoFocus={autoFocus}
      />
      {onCancelar && (
        <button type="button" className="btn btn-texto" onClick={onCancelar}>
          Cancelar
        </button>
      )}
      <button type="submit" className="btn btn-primary" disabled={vazio || enviando}>
        {textoBotao}
      </button>
    </form>
  );
}

/** Um comentário (ou resposta), com curtir, responder e o menu "…". */
function Comentario({ avaliacao, comentario, ehResposta = false, onResponder, onIrParaAutor }) {
  const { usuario, exigirLogin } = useAuth();
  const { ehAmigo, curtiuComentario, curtirComentario, editarComentario, excluirComentario } = useSocial();
  const { confirmar, avisar } = useUi();
  const [menu, setMenu] = useState(false);
  const [editando, setEditando] = useState(false);

  const meu = usuario && Number(usuario.id) === Number(comentario.autorId);
  const curtiu = curtiuComentario(comentario);
  const falhou = (err) => {
    avisar(err?.message || 'Não deu para salvar agora. Tente de novo.', { tipo: 'erro' });
    return false;
  };
  const doAutor = Number(comentario.autorId) === Number(avaliacao.autorId);

  const excluir = async () => {
    setMenu(false);
    const ok = await confirmar({
      titulo: 'Excluir comentário?',
      texto: ehResposta ? 'A resposta some para todo mundo.' : 'O comentário e as respostas dele somem para todo mundo.',
      textoAcao: 'Excluir',
      perigo: true,
    });
    if (ok) {
      excluirComentario(avaliacao, comentario.id)
        .then(() => avisar('Comentário excluído'))
        .catch(falhou);
    }
  };

  return (
    <div className={`${styles.comentario} ${ehResposta ? styles.resposta : ''}`}>
      <button type="button" className={styles.semEstilo} onClick={() => onIrParaAutor?.(comentario.autorId)}>
        <Avatar nome={comentario.autorNome} foto={comentario.autorFoto} cor={comentario.autorCor} tamanho={ehResposta ? 24 : 28} />
      </button>
      <div className={styles.comentarioCorpo}>
        <div className={styles.comentarioTopo}>
          <button type="button" className={styles.nomeLink} onClick={() => onIrParaAutor?.(comentario.autorId)}>
            {comentario.autorNome}
          </button>
          {doAutor ? <TagAutor /> : ehAmigo(comentario.autorId) && <TagAmigo />}
          <span className={styles.quando}>
            {tempoRelativo(comentario.criadoEm)}
            {comentario.editado && ' · editado'}
          </span>
        </div>

        {editando ? (
          <CaixaTexto
            inicial={comentario.texto}
            rotulo="Editar comentário"
            textoBotao="Salvar"
            autoFocus
            onCancelar={() => setEditando(false)}
            onEnviar={(texto) =>
              editarComentario(avaliacao, comentario.id, texto)
                .then(() => setEditando(false))
                .catch(falhou)
            }
          />
        ) : (
          <p className={styles.comentarioTexto}>{comentario.texto}</p>
        )}

        <div className={styles.comentarioAcoes}>
          <button
            type="button"
            className={`${styles.curtirComentario} ${curtiu ? styles.curtido : ''}`}
            onClick={() => exigirLogin(() => curtirComentario(comentario).catch(falhou), 'curtir comentários')}
            aria-pressed={curtiu}
            aria-label="Curtir comentário"
          >
            <Heart size={13} fill={curtiu ? 'currentColor' : 'none'} />
            {(comentario.curtidas || 0) + (curtiu ? 1 : 0)}
          </button>
          <button type="button" className={styles.textoAcao} onClick={onResponder}>
            Responder
          </button>
          <div className={styles.menuEnvoltorio}>
            <button type="button" className={styles.textoAcao} onClick={() => setMenu((v) => !v)} aria-label="Mais opções">
              <MoreHorizontal size={16} />
            </button>
            {menu && (
              <div className={styles.menu} role="menu" onMouseLeave={() => setMenu(false)}>
                {meu ? (
                  <>
                    <button type="button" role="menuitem" onClick={() => { setMenu(false); setEditando(true); }}>
                      Editar
                    </button>
                    <button type="button" role="menuitem" className={styles.menuPerigo} onClick={excluir}>
                      Excluir
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenu(false);
                      avisar('Denúncia enviada. Obrigado por avisar.');
                    }}
                  >
                    Denunciar
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Seção de comentários do card aberto: um nível de resposta, ordem
 * "Mais relevantes" ou "Mais recentes", 10 por vez.
 */
export const Comentarios = forwardRef(function Comentarios({ avaliacao, onIrParaAutor }, ref) {
  const { usuario, exigirLogin } = useAuth();
  const { perfil, comentariosDe, carregarComentarios, comentar, contagens } = useSocial();
  const { avisar } = useUi();
  const [erroCarregar, setErroCarregar] = useState(false);

  // Comentários do banco são buscados ao abrir o card
  useEffect(() => {
    setErroCarregar(false);
    carregarComentarios(avaliacao).catch(() => setErroCarregar(true));
  }, [avaliacao.id, avaliacao.exemplo, carregarComentarios]); // eslint-disable-line react-hooks/exhaustive-deps

  const falhou = (err) => {
    avisar(err?.message || 'Não deu para publicar agora. Tente de novo.', { tipo: 'erro' });
    return false;
  };
  const [ordem, setOrdem] = useState('relevantes');
  const [pagina, setPagina] = useState(1);
  const [respondendo, setRespondendo] = useState(null);
  const [abertas, setAbertas] = useState({});

  const lista = [...comentariosDe(avaliacao)].sort((a, b) =>
    ordem === 'recentes'
      ? new Date(b.criadoEm) - new Date(a.criadoEm)
      : b.curtidas + b.respostas.length - (a.curtidas + a.respostas.length),
  );
  const visiveis = lista.slice(0, pagina * POR_PAGINA);
  const total = contagens(avaliacao).comentarios;

  const meuAvatar = usuario ? (
    <Avatar nome={nomePublico(usuario)} foto={perfil?.foto} tamanho={32} />
  ) : (
    <Avatar nome="" cor="#e4e4e4" tamanho={32} />
  );

  const responder = (comentario) =>
    exigirLogin(() => setRespondendo(comentario.id), 'responder');

  return (
    <section className={styles.comentarios} ref={ref} aria-labelledby="titulo-comentarios">
      <div className={styles.comentariosTopo}>
        <h3 id="titulo-comentarios">Comentários ({total})</h3>
        <label className={styles.ordem}>
          <span className="sr-only">Ordenar comentários</span>
          <select value={ordem} onChange={(e) => setOrdem(e.target.value)}>
            <option value="relevantes">Mais relevantes</option>
            <option value="recentes">Mais recentes</option>
          </select>
          <ChevronDown size={14} aria-hidden="true" />
        </label>
      </div>

      {usuario ? (
        <CaixaTexto
          rotulo="Escreva um comentário..."
          textoBotao="Publicar"
          avatar={meuAvatar}
          onEnviar={(texto) => comentar(avaliacao, texto).catch(falhou)}
        />
      ) : (
        <button
          type="button"
          className={styles.caixaVisitante}
          onClick={() => exigirLogin(() => {}, 'comentar')}
        >
          {meuAvatar}
          <span>Entre para comentar</span>
        </button>
      )}

      {erroCarregar && <p className={styles.semComentarios}>Não deu para carregar os comentários.</p>}
      {!erroCarregar && lista.length === 0 && <p className={styles.semComentarios}>Ninguém comentou ainda. Comece a conversa.</p>}

      {visiveis.map((c) => {
        const mostrarTodas = abertas[c.id];
        const respostas = mostrarTodas ? c.respostas : c.respostas.slice(0, 1);
        const escondidas = c.respostas.length - respostas.length;
        return (
          <div key={c.id} className={styles.fio}>
            <Comentario
              avaliacao={avaliacao}
              comentario={c}
              onResponder={() => responder(c)}
              onIrParaAutor={onIrParaAutor}
            />
            {respostas.map((r) => (
              <Comentario
                key={r.id}
                avaliacao={avaliacao}
                comentario={r}
                ehResposta
                // Resposta de resposta vai para o mesmo fio (só um nível)
                onResponder={() => responder(c)}
                onIrParaAutor={onIrParaAutor}
              />
            ))}
            {escondidas > 0 && (
              <button
                type="button"
                className={`${styles.linkVerde} ${styles.recuo}`}
                onClick={() => setAbertas({ ...abertas, [c.id]: true })}
              >
                Ver mais {escondidas} {escondidas === 1 ? 'resposta' : 'respostas'}
              </button>
            )}
            {respondendo === c.id && (
              <div className={styles.recuo}>
                <CaixaTexto
                  rotulo={`Responder a ${c.autorNome}`}
                  textoBotao="Responder"
                  autoFocus
                  onCancelar={() => setRespondendo(null)}
                  onEnviar={(texto) =>
                    comentar(avaliacao, texto, c.id)
                      .then(() => {
                        setRespondendo(null);
                        setAbertas({ ...abertas, [c.id]: true });
                      })
                      .catch(falhou)
                  }
                />
              </div>
            )}
          </div>
        );
      })}

      {visiveis.length < lista.length && (
        <button type="button" className={styles.linkVerde} onClick={() => setPagina(pagina + 1)}>
          Ver mais comentários
        </button>
      )}
    </section>
  );
});
