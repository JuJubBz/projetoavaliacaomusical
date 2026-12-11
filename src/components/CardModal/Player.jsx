import { Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import styles from './CardModal.module.css';

const formatar = (s) => `0:${String(Math.floor(s || 0)).padStart(2, '0')}`;

/**
 * Player do trecho de 30 s (prévia do Deezer).
 * Sem URL, ou se o áudio falhar, mostra o estado "Trecho indisponível".
 */
export function Player({ url, faixa }) {
  const audio = useRef(null);
  const [tocando, setTocando] = useState(false);
  const [tempo, setTempo] = useState(0);
  const [duracao, setDuracao] = useState(30);
  const [falhou, setFalhou] = useState(false);

  // Troca de card: para o áudio e zera o estado
  useEffect(() => {
    setTocando(false);
    setTempo(0);
    setFalhou(false);
  }, [url]);

  if (!url || falhou) {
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
    if (!audio.current) return;
    if (tocando) audio.current.pause();
    else audio.current.play().catch(() => setFalhou(true));
  };

  const pular = (e) => {
    const barra = e.currentTarget.getBoundingClientRect();
    const posicao = (e.clientX - barra.left) / barra.width;
    if (audio.current) audio.current.currentTime = posicao * duracao;
  };

  return (
    <div className={styles.player}>
      <audio
        ref={audio}
        src={url}
        preload="none"
        onPlay={() => setTocando(true)}
        onPause={() => setTocando(false)}
        onEnded={() => setTocando(false)}
        onTimeUpdate={(e) => setTempo(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuracao(e.currentTarget.duration || 30)}
        onError={() => setFalhou(true)}
      />
      <button
        type="button"
        className={styles.playBotao}
        onClick={alternar}
        aria-label={tocando ? 'Pausar trecho' : 'Tocar trecho'}
      >
        {tocando ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
      </button>
      <div className={styles.playerInfo}>
        <strong>{faixa} · trecho</strong>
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
    </div>
  );
}
