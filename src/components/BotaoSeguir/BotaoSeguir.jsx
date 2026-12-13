import { Check } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocial } from '../../context/SocialContext';
import { useUi } from '../../context/UiContext';
import styles from './BotaoSeguir.module.css';

/**
 * 5.5 · Botão Seguir, com os estados do Figma:
 * Seguir (verde) · Seguir de volta (verde) · Seguindo (contorno) · Amigos ✓ (contorno) · Visitante → popup de login.
 * Em "Seguindo" e "Amigos ✓", o clique abre um menu com "Deixar de seguir".
 */
export function BotaoSeguir({ pessoaId, nome, compacto = false }) {
  const { usuario, exigirLogin } = useAuth();
  const { segue, meSegue, ehAmigo, alternarSeguir } = useSocial();
  const { confirmar, avisar } = useUi();
  const [menuAberto, setMenuAberto] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!menuAberto) return undefined;
    const fechar = (e) => !ref.current?.contains(e.target) && setMenuAberto(false);
    document.addEventListener('mousedown', fechar);
    return () => document.removeEventListener('mousedown', fechar);
  }, [menuAberto]);

  // O próprio usuário não vê o botão
  if (usuario && Number(usuario.id) === Number(pessoaId)) return null;

  const amigos = ehAmigo(pessoaId);
  const seguindo = segue(pessoaId);
  const tamanho = compacto ? styles.compacto : '';

  const falhou = (erro) => avisar(erro?.message || 'Não deu para atualizar. Tente de novo.', { tipo: 'erro' });

  const seguir = () =>
    exigirLogin(() => {
      alternarSeguir(pessoaId)
        .then(() => avisar(`Você agora segue ${nome}`))
        .catch(falhou);
    }, `seguir ${nome}`);

  const deixarDeSeguir = async () => {
    setMenuAberto(false);
    if (amigos) {
      const ok = await confirmar({
        titulo: `Deixar de seguir ${nome}?`,
        texto: 'Vocês deixam de ser amigos.',
        textoAcao: 'Deixar de seguir',
        perigo: true,
      });
      if (!ok) return;
    }
    alternarSeguir(pessoaId).catch(falhou);
  };

  if (!usuario || !seguindo) {
    return (
      <button type="button" className={`${styles.botao} ${styles.cheio} ${tamanho}`} onClick={seguir}>
        {usuario && meSegue(pessoaId) ? 'Seguir de volta' : 'Seguir'}
      </button>
    );
  }

  return (
    <div className={styles.envoltorio} ref={ref}>
      <button
        type="button"
        className={`${styles.botao} ${styles.contorno} ${tamanho}`}
        onClick={() => setMenuAberto((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={menuAberto}
      >
        {amigos ? (
          <>
            Amigos <Check size={14} aria-hidden="true" />
          </>
        ) : (
          'Seguindo'
        )}
      </button>
      {menuAberto && (
        <div className={styles.menu} role="menu">
          <button type="button" role="menuitem" onClick={deixarDeSeguir}>
            Deixar de seguir
          </button>
        </div>
      )}
    </div>
  );
}

/** RF25 · Seguir artista: "Seguir" (verde) ou "Seguindo" (contorno; clicar de novo deixa de seguir). */
export function BotaoSeguirArtista({ artistaId, nome }) {
  const { exigirLogin } = useAuth();
  const { segueArtista, alternarSeguirArtista } = useSocial();
  const { avisar } = useUi();
  const seguindo = segueArtista(artistaId);

  const alternar = () =>
    exigirLogin(() => {
      const vaiSeguir = !segueArtista(artistaId);
      alternarSeguirArtista(artistaId)
        .then(() => avisar(vaiSeguir ? `Você agora segue ${nome}` : `Você deixou de seguir ${nome}`))
        .catch((erro) => avisar(erro?.message || 'Não deu para atualizar. Tente de novo.', { tipo: 'erro' }));
    }, `seguir ${nome}`);

  return (
    <button
      type="button"
      className={`${styles.botao} ${seguindo ? styles.contorno : styles.cheio}`}
      onClick={alternar}
      aria-pressed={seguindo}
      title={seguindo ? 'Deixar de seguir' : undefined}
    >
      {seguindo ? 'Seguindo' : 'Seguir'}
    </button>
  );
}
