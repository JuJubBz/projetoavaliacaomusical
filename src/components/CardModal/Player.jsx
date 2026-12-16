import { Pause, Play, Volume1, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { api } from '../../services/api';
import styles from './CardModal.module.css';

const formatar = (s) => `0:${String(Math.floor(s || 0)).padStart(2, '0')}`;
const normalizar = (t = '') => t.trim().toLowerCase();

/** Volume do trecho (0 a 1). Começa em 60% e fica guardado no navegador para as próximas vezes. */
const CHAVE_VOLUME = 'riffreview_volume';
const VOLUME_PADRAO = 0.6;

function lerVolume() {
  try {
    const salvo = localStorage.getItem(CHAVE_VOLUME);
    const valor = salvo === null ? NaN : Number(salvo);
    return Number.isFinite(valor) && valor >= 0 && valor <= 1 ? valor : VOLUME_PADRAO;
  } catch {
    return VOLUME_PADRAO;
  }
}

function guardarVolume(valor) {
  try {
    localStorage.setItem(CHAVE_VOLUME, String(valor));
  } catch {
    // Sem armazenamento (aba anônima bloqueada etc.): o volume vale só nesta janela
  }
}

/**
 * Busca no Deezer um link novo de prévia para a faixa.
 * Os links de prévia do Deezer expiram depois de um tempo, então o link salvo
 * na avaliação pode não tocar mais. Prefere o resultado com o mesmo título da faixa.
 */
async function buscarPreviaNova(faixa, artista) {
  const lista = (await api.buscarDeezer(`${faixa} ${artista || ''}`.trim(), 'MUSICA')) || [];
  const comPrevia = lista.filter((item) => item.trechoAudioUrl);
  const mesmoTitulo = comPrevia.find((item) => normalizar(item.titulo) === normalizar(faixa));
  return (mesmoTitulo || comPrevia[0])?.trechoAudioUrl || null;
}

/**
 * Player do trecho de 30 s (prévia do Deezer).
 * Se o link salvo falhar (ou não existir), busca um link novo uma vez antes de
 * mostrar o estado "Trecho indisponível".
 * O volume é do próprio elemento <audio> (0 a 100%): não muda o arquivo nem a API.
 */
export function Player({ url, faixa, artista }) {
  const audio = useRef(null);
  const tocarAoCarregar = useRef(false);
  const [fonte, setFonte] = useState(url || null);
  const renovou = useRef(false);
  const buscandoRef = useRef(false);
  const [buscando, setBuscando] = useState(false);
  const [tocando, setTocando] = useState(false);
  const [tempo, setTempo] = useState(0);
  const [duracao, setDuracao] = useState(30);
  const [falhou, setFalhou] = useState(false);
  const [volume, setVolume] = useState(lerVolume);
  // Volume para onde o ícone devolve o som depois de silenciar
  const volumeAntesDeSilenciar = useRef(volume > 0 ? volume : VOLUME_PADRAO);

  // Aplica o volume no áudio, inclusive quando o link do trecho é trocado por um novo
  useEffect(() => {
    if (audio.current) audio.current.volume = volume;
  }, [volume, fonte]);

  const mudarVolume = (valor) => {
    setVolume(valor);
    guardarVolume(valor);
    if (valor > 0) volumeAntesDeSilenciar.current = valor;
  };

  const alternarSom = () => mudarVolume(volume > 0 ? 0 : volumeAntesDeSilenciar.current);

  // Troca de card: para o áudio e zera o estado
  useEffect(() => {
    setFonte(url || null);
    renovou.current = false;
    buscandoRef.current = false;
    setBuscando(false);
    setTocando(false);
    setTempo(0);
    setFalhou(false);
    tocarAoCarregar.current = false;
  }, [url, faixa]);

  // Depois de trocar o link por um novo, toca assim que o elemento recebe a fonte
  useEffect(() => {
    if (!fonte || !tocarAoCarregar.current || !audio.current) return;
    tocarAoCarregar.current = false;
    audio.current.load();
    audio.current.play().catch(() => setFalhou(true));
  }, [fonte]);

  const renovarEtocar = async () => {
    // Só tenta renovar uma vez (onError e play() podem falhar juntos)
    if (renovou.current) {
      if (!buscandoRef.current) setFalhou(true);
      return;
    }
    renovou.current = true;
    buscandoRef.current = true;
    setBuscando(true);
    try {
      const nova = await buscarPreviaNova(faixa, artista);
      if (!nova || nova === fonte) {
        setFalhou(true);
        return;
      }
      tocarAoCarregar.current = true;
      setFonte(nova);
    } catch {
      setFalhou(true);
    } finally {
      buscandoRef.current = false;
      setBuscando(false);
    }
  };

  if (falhou || (!fonte && !faixa)) {
    return (
      <div className={`${styles.player} ${styles.playerIndisponivel}`}>
        <span className={styles.playBotao} aria-hidden="true">
          <Play size={18} />
        </span>
        <div className={styles.playerInfo}>
          <strong>Trecho indisponível</strong>
          <span>Esta obra não tem prévia de áudio.</span>
        </div>
      </div>
    );
  }

  const alternar = () => {
    if (buscando) return;
    if (!fonte) {
      renovarEtocar();
      return;
    }
    if (!audio.current) return;
    if (tocando) audio.current.pause();
    else audio.current.play().catch(renovarEtocar);
  };

  const pular = (e) => {
    const barra = e.currentTarget.getBoundingClientRect();
    const posicao = (e.clientX - barra.left) / barra.width;
    if (audio.current) audio.current.currentTime = posicao * duracao;
  };

  return (
    <div className={styles.player}>
      {fonte && (
        <audio
          ref={audio}
          src={fonte}
          preload="none"
          onPlay={() => setTocando(true)}
          onPause={() => setTocando(false)}
          onEnded={() => setTocando(false)}
          onTimeUpdate={(e) => setTempo(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDuracao(e.currentTarget.duration || 30)}
          onError={renovarEtocar}
        />
      )}
      <button
        type="button"
        className={styles.playBotao}
        onClick={alternar}
        aria-label={tocando ? 'Pausar trecho' : 'Tocar trecho'}
        disabled={buscando}
      >
        {tocando ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
      </button>
      <div className={styles.playerInfo}>
        <strong>{buscando ? 'Carregando trecho...' : `${faixa} · trecho`}</strong>
        <div
          className={styles.progresso}
          onClick={pular}
          role="slider"
          aria-label="Posição do trecho"
          aria-valuemin={0}
          aria-valuemax={Math.round(duracao)}
          aria-valuenow={Math.round(tempo)}
        >
          <span style={{ width: `${(tempo / duracao) * 100}%` }} />
        </div>
        <span>
          {formatar(tempo)} / {formatar(duracao)}
        </span>
      </div>
      <div className={styles.volume}>
        <button
          type="button"
          className={styles.volumeBotao}
          onClick={alternarSom}
          aria-label={volume === 0 ? 'Ativar o som' : 'Silenciar'}
          title={volume === 0 ? 'Ativar o som' : 'Silenciar'}
        >
          {volume === 0 ? <VolumeX size={18} /> : volume < 0.5 ? <Volume1 size={18} /> : <Volume2 size={18} />}
        </button>
        <input
          type="range"
          min="0"
          max="100"
          step="1"
          value={Math.round(volume * 100)}
          onChange={(e) => mudarVolume(Number(e.target.value) / 100)}
          className={styles.volumeBarra}
          aria-label="Volume"
          aria-valuetext={`${Math.round(volume * 100)}%`}
          title={`Volume: ${Math.round(volume * 100)}%`}
        />
      </div>
    </div>
  );
}
