import { Pause, Play, Search, Star } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Capa } from '../../components/Capa/Capa';
import { ReviewCard } from '../../components/ReviewCard/ReviewCard';
import { useAuth } from '../../context/AuthContext';
import { useSocial } from '../../context/SocialContext';
import { useUi } from '../../context/UiContext';
import { GENEROS } from '../../data/exemplo';
import * as dados from '../../services/dados';
import { reduzirImagem } from '../../utils/foto';
import { ROTULOS_NOTA, nomeDoTipo, nomePublico } from '../../utils/formatar';
import styles from './CreateReviewPage.module.css';

const MIN_TEXTO = 20;
const MAX_TEXTO = 2000;
const TAMANHO_MAX_IMAGEM = 5 * 1024 * 1024;

const MANUAL_VAZIO = { titulo: '', tipo: 'ALBUM', artistaNome: '', genero: '', anoLancamento: '', capaUrl: '' };

/** Transforma os campos da avaliação de volta na obra, para o modo de edição. */
const obraDaAvaliacao = (a) => ({
  id: a.obraId,
  titulo: a.obraTitulo,
  tipo: a.obraTipo,
  genero: a.obraGenero,
  // A capa da obra, não a imagem que a pessoa enviou para o card
  capaUrl: a.capaDaObra ?? a.obraCapaUrl,
  cor: a.obraCor,
  ano: a.obraAno,
  faixa: a.obraFaixa,
  trechoAudioUrl: a.obraTrechoAudioUrl,
  artistaId: a.artistaId,
  artistaNome: a.artistaNome,
});

function Passo({ numero, titulo, children }) {
  return (
    <section className={styles.passo} aria-labelledby={`passo-${numero}`}>
      <h2 id={`passo-${numero}`} className={styles.passoTitulo}>
        <span className={styles.numero}>{numero}</span>
        {titulo}
      </h2>
      {children}
    </section>
  );
}

/**
 * C2 · Nova avaliação (e edição, quando recebe avaliacaoId).
 * 1. obra (busca no Deezer ou cadastro manual) · 2. nota · 3. opinião (20 a 2000 caracteres) · 4. imagem.
 * À direita, a prévia do card. Rodapé fixo com Cancelar e Publicar.
 */
export function CreateReviewPage({ obraIdInicial, obraInicial, avaliacaoId, onPublicado, onCancelar, onEditarExistente }) {
  const { usuario } = useAuth();
  const { perfil } = useSocial();
  const { avisar, confirmar } = useUi();
  const editando = Boolean(avaliacaoId);
  const inputImagem = useRef(null);

  const [original, setOriginal] = useState(null);
  const [obra, setObra] = useState(obraInicial || null);
  const [modoObra, setModoObra] = useState('busca');
  const [termo, setTermo] = useState('');
  const [resultados, setResultados] = useState(null);
  const [buscando, setBuscando] = useState(false);
  const [manual, setManual] = useState(MANUAL_VAZIO);
  const [nota, setNota] = useState(0);
  const [notaHover, setNotaHover] = useState(0);
  const [texto, setTexto] = useState('');
  const [imagem, setImagem] = useState(null);
  const [jaAvaliou, setJaAvaliou] = useState(null);
  const [tentou, setTentou] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [tocando, setTocando] = useState('');
  const audio = useRef(null);

  // Edição: carrega a avaliação. Criação vinda de "Avaliar esta obra": carrega a obra.
  useEffect(() => {
    let ativo = true;
    if (editando) {
      dados
        .buscarAvaliacao(avaliacaoId)
        .then((a) => {
          if (!ativo) return;
          setOriginal(a);
          setObra(obraDaAvaliacao(a));
          setNota(a.nota);
          setTexto(a.texto);
          setImagem(a.imagemUrl || null);
        })
        .catch(() => ativo && setErro('Não encontramos essa avaliação.'));
    } else if (obraIdInicial && !obraInicial) {
      dados.buscarObra(obraIdInicial).then((o) => ativo && o && setObra(o)).catch(() => {});
    }
    return () => {
      ativo = false;
    };
  }, [editando, avaliacaoId, obraIdInicial, obraInicial]);

  // Aviso se a pessoa já avaliou essa obra
  useEffect(() => {
    setJaAvaliou(null);
    if (!obra?.id || editando || !usuario) return undefined;
    let ativo = true;
    dados
      .listarAvaliacoesDaObra(obra.id)
      .then((lista) => {
        const minha = lista.find((a) => Number(a.autorId) === Number(usuario.id));
        if (ativo) setJaAvaliou(minha || null);
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [obra, editando, usuario]);

  useEffect(() => () => audio.current?.pause(), []);

  const buscar = async (e) => {
    e.preventDefault();
    if (termo.trim().length < 2) return;
    setBuscando(true);
    try {
      setResultados(await dados.buscarObras(termo));
    } catch {
      setResultados([]);
    } finally {
      setBuscando(false);
    }
  };

  const ouvirPrevia = (url) => {
    if (!url) return;
    if (tocando === url) {
      audio.current?.pause();
      setTocando('');
      return;
    }
    audio.current?.pause();
    audio.current = new Audio(url);
    audio.current.play().catch(() => avisar('Não deu para tocar a prévia.', { tipo: 'erro' }));
    audio.current.onended = () => setTocando('');
    setTocando(url);
  };

  const escolherImagem = (e) => {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (!arquivo) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(arquivo.type)) {
      avisar('Use uma imagem JPG, PNG ou WEBP.', { tipo: 'erro' });
      return;
    }
    if (arquivo.size > TAMANHO_MAX_IMAGEM) {
      avisar('A imagem precisa ter até 5 MB.', { tipo: 'erro' });
      return;
    }
    // Reduz antes de enviar (lado maior até 1600 px); o upload acontece ao publicar
    reduzirImagem(arquivo)
      .then(setImagem)
      .catch((err) => avisar(err.message, { tipo: 'erro' }));
  };

  const tamanho = texto.trim().length;
  const erros = {
    obra: !obra && modoObra === 'busca' ? 'Escolha o que você vai avaliar.' : '',
    manual:
      !obra && modoObra === 'manual' && (!manual.titulo.trim() || !manual.artistaNome.trim())
        ? 'Preencha o título e o artista.'
        : '',
    nota: nota === 0 ? 'Escolha uma nota de 1 a 5.' : '',
    texto:
      tamanho < MIN_TEXTO
        ? `Escreva pelo menos ${MIN_TEXTO} caracteres (faltam ${MIN_TEXTO - tamanho}).`
        : tamanho > MAX_TEXTO
          ? `O texto passou do limite de ${MAX_TEXTO} caracteres.`
          : '',
  };
  const valido = !Object.values(erros).some(Boolean);
  const imagemOriginal = original?.imagemUrl || null;
  const mudou = editando
    ? original && (nota !== original.nota || texto !== original.texto || imagem !== imagemOriginal)
    : obra || nota || texto;

  const cancelar = async () => {
    if (mudou) {
      const ok = await confirmar({
        titulo: editando ? 'Descartar alterações?' : 'Descartar avaliação?',
        texto: 'O que você escreveu não será salvo.',
        textoAcao: 'Descartar',
        perigo: true,
      });
      if (!ok) return;
    }
    onCancelar(original);
  };

  const publicar = async () => {
    setTentou(true);
    if (!valido) return;
    setSalvando(true);
    setErro('');
    try {
      let resultado;
      if (editando) {
        // undefined = não mexeu na imagem; null = voltou para a capa da obra
        const imagemUrl = imagem === imagemOriginal ? undefined : imagem;
        resultado = await dados.atualizarAvaliacao(original, { nota, texto: texto.trim(), imagemUrl }, usuario);
        avisar('Avaliação atualizada');
      } else {
        let obraFinal = obra;
        if (!obraFinal) {
          obraFinal = await dados.cadastrarObraManual({
            ...manual,
            anoLancamento: manual.anoLancamento ? Number(manual.anoLancamento) : null,
          });
        }
        resultado = await dados.criarAvaliacao({ obra: obraFinal, nota, texto: texto.trim(), imagemUrl: imagem }, usuario);
        avisar('Avaliação publicada');
      }
      onPublicado(resultado);
    } catch (err) {
      setErro(err.message || 'Não deu para salvar agora. Tente de novo.');
    } finally {
      setSalvando(false);
    }
  };

  // Prévia: monta uma avaliação com o que já foi preenchido
  const obraPrevia = obra || (modoObra === 'manual' ? { ...manual, cor: '#2e4a3b' } : null);
  const previa = {
    id: 'previa',
    obraTitulo: obraPrevia?.titulo || 'Título da obra',
    obraTipo: obraPrevia?.tipo || 'ALBUM',
    obraCapaUrl: imagem || obraPrevia?.capaUrl || null,
    obraCor: obraPrevia?.cor || '#c8c8c4',
    artistaNome: obraPrevia?.artistaNome || 'Artista',
    autorId: usuario?.id,
    autorNome: nomePublico(usuario),
    autorFoto: perfil?.foto,
    nota,
    texto: texto || 'Sua opinião aparece aqui.',
    util: original?.util || 0,
    concordo: original?.concordo || 0,
    exemplo: true,
  };

  const notaMostrada = notaHover || nota;

  return (
    <div className={styles.pagina}>
      <div className={styles.colunas}>
        <div className={styles.formulario}>
          <h1 className={styles.titulo}>{editando ? 'Editar avaliação' : 'Nova avaliação'}</h1>

          {erro && (
            <div className={styles.alerta} role="alert">
              {erro}
            </div>
          )}

          <Passo numero={1} titulo="O que você vai avaliar?">
            {obra ? (
              <div className={styles.obraEscolhida}>
                <Capa url={obra.capaUrl} cor={obra.cor} className={styles.obraCapa} />
                <div className={styles.obraInfo}>
                  <strong>{obra.titulo}</strong>
                  <span>
                    {[nomeDoTipo(obra.tipo), obra.artistaNome, obra.ano].filter(Boolean).join(' · ')}
                  </span>
                </div>
                {!editando && (
                  <button type="button" className={styles.linkVerde} onClick={() => setObra(null)}>
                    Trocar
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className={styles.alternar} role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={modoObra === 'busca'}
                    className={modoObra === 'busca' ? styles.alternarAtivo : ''}
                    onClick={() => setModoObra('busca')}
                  >
                    Buscar no Deezer
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={modoObra === 'manual'}
                    className={modoObra === 'manual' ? styles.alternarAtivo : ''}
                    onClick={() => setModoObra('manual')}
                  >
                    Cadastrar manualmente
                  </button>
                </div>

                {modoObra === 'busca' ? (
                  <>
                    <form className={styles.busca} onSubmit={buscar} role="search">
                      <Search size={18} aria-hidden="true" />
                      <input
                        value={termo}
                        onChange={(e) => setTermo(e.target.value)}
                        placeholder="Nome do álbum, música ou artista"
                        aria-label="Buscar obra"
                      />
                      <button type="submit" className="btn btn-primary" disabled={buscando || termo.trim().length < 2}>
                        {buscando ? 'Buscando...' : 'Buscar'}
                      </button>
                    </form>

                    {resultados && resultados.length === 0 && (
                      <p className={styles.ajuda}>
                        Nada encontrado.{' '}
                        <button type="button" className={styles.linkVerde} onClick={() => setModoObra('manual')}>
                          Cadastrar manualmente
                        </button>
                      </p>
                    )}

                    {resultados?.length > 0 && (
                      <ul className={styles.resultados}>
                        {resultados.map((item) => (
                          <li key={item.id ?? item.deezerId}>
                            <button type="button" className={styles.resultado} onClick={() => setObra(item)}>
                              <Capa url={item.capaUrl} cor={item.cor} className={styles.resultadoCapa} />
                              <span className={styles.obraInfo}>
                                <strong>{item.titulo}</strong>
                                <span>{[nomeDoTipo(item.tipo), item.artistaNome].filter(Boolean).join(' · ')}</span>
                              </span>
                            </button>
                            {item.trechoAudioUrl && (
                              <button
                                type="button"
                                className={styles.ouvir}
                                onClick={() => ouvirPrevia(item.trechoAudioUrl)}
                                aria-label={tocando === item.trechoAudioUrl ? 'Pausar prévia' : 'Ouvir prévia'}
                              >
                                {tocando === item.trechoAudioUrl ? <Pause size={16} /> : <Play size={16} />}
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                ) : (
                  <div className={styles.manual}>
                    <label className={styles.campo}>
                      Título
                      <input value={manual.titulo} onChange={(e) => setManual({ ...manual, titulo: e.target.value })} />
                    </label>
                    <label className={styles.campo}>
                      Artista
                      <input
                        value={manual.artistaNome}
                        onChange={(e) => setManual({ ...manual, artistaNome: e.target.value })}
                      />
                    </label>
                    <label className={styles.campo}>
                      Tipo
                      <select value={manual.tipo} onChange={(e) => setManual({ ...manual, tipo: e.target.value })}>
                        <option value="ALBUM">Álbum</option>
                        <option value="MUSICA">Música</option>
                      </select>
                    </label>
                    <label className={styles.campo}>
                      Gênero
                      <select value={manual.genero} onChange={(e) => setManual({ ...manual, genero: e.target.value })}>
                        <option value="">Escolha</option>
                        {GENEROS.map((g) => (
                          <option key={g}>{g}</option>
                        ))}
                      </select>
                    </label>
                    <label className={styles.campo}>
                      Ano
                      <input
                        type="number"
                        min="1900"
                        max={new Date().getFullYear()}
                        value={manual.anoLancamento}
                        onChange={(e) => setManual({ ...manual, anoLancamento: e.target.value })}
                      />
                    </label>
                    <label className={styles.campo}>
                      Link da capa (opcional)
                      <input value={manual.capaUrl} onChange={(e) => setManual({ ...manual, capaUrl: e.target.value })} />
                    </label>
                  </div>
                )}
              </>
            )}
            {tentou && (erros.obra || erros.manual) && <p className={styles.erro}>{erros.obra || erros.manual}</p>}

            {jaAvaliou && (
              <div className={styles.aviso}>
                Você já avaliou esta obra.{' '}
                <button type="button" className={styles.linkVerde} onClick={() => onEditarExistente(jaAvaliou)}>
                  Editar a avaliação que já existe
                </button>
              </div>
            )}
          </Passo>

          <Passo numero={2} titulo="Sua nota">
            <div className={styles.estrelas} role="radiogroup" aria-label="Nota" onMouseLeave={() => setNotaHover(0)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={nota === n}
                  aria-label={`${n} – ${ROTULOS_NOTA[n]}`}
                  className={styles.estrela}
                  onClick={() => setNota(n)}
                  onMouseEnter={() => setNotaHover(n)}
                >
                  <Star size={30} strokeWidth={1.6} fill={n <= notaMostrada ? 'currentColor' : 'none'} />
                </button>
              ))}
              {notaMostrada > 0 && (
                <span className={styles.rotuloNota}>
                  {notaMostrada} · {ROTULOS_NOTA[notaMostrada]}
                </span>
              )}
            </div>
            {tentou && erros.nota && <p className={styles.erro}>{erros.nota}</p>}
          </Passo>

          <Passo numero={3} titulo="Sua opinião">
            <div className={`${styles.areaTexto} ${tentou && erros.texto ? styles.areaErro : ''}`}>
              <textarea
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                maxLength={MAX_TEXTO}
                placeholder="O que chamou sua atenção? Qual faixa você indicaria?"
                aria-label="Sua opinião"
                aria-invalid={Boolean(tentou && erros.texto)}
              />
              <span className={styles.contador}>
                {tamanho} / {MAX_TEXTO.toLocaleString('pt-BR')}
              </span>
            </div>
            {tentou && erros.texto && <p className={styles.erro}>{erros.texto}</p>}
          </Passo>

          <Passo numero={4} titulo="Imagem">
            <div className={styles.imagem}>
              <Capa url={imagem || obraPrevia?.capaUrl} cor={obraPrevia?.cor || '#c8c8c4'} className={styles.obraCapa} />
              <div className={styles.obraInfo}>
                <span>{imagem ? 'Usando a sua imagem' : 'Usando a capa do álbum'}</span>
                <div className={styles.imagemAcoes}>
                  <button type="button" className={styles.linkVerde} onClick={() => inputImagem.current?.click()}>
                    Usar outra imagem
                  </button>
                  {imagem && (
                    <button type="button" className={styles.linkCinza} onClick={() => setImagem(null)}>
                      Voltar para a capa
                    </button>
                  )}
                </div>
              </div>
              <input ref={inputImagem} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={escolherImagem} />
            </div>
          </Passo>
        </div>

        <aside className={styles.previa} aria-label="Prévia do card">
          <span className={styles.previaRotulo}>Prévia do card</span>
          <div className={styles.previaCard}>
            <ReviewCard avaliacao={previa} previa />
          </div>
        </aside>
      </div>

      <div className={styles.rodape}>
        <button type="button" className="btn btn-outline" onClick={cancelar}>
          Cancelar
        </button>
        <button type="button" className="btn btn-primary" onClick={publicar} disabled={salvando}>
          {salvando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Publicar'}
        </button>
      </div>
    </div>
  );
}
