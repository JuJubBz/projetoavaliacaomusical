import { Camera, Check } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AuthLayout } from '../../components/AuthLayout/AuthLayout';
import { Avatar } from '../../components/Avatar/Avatar';
import { Capa } from '../../components/Capa/Capa';
import { useAuth } from '../../context/AuthContext';
import { sugerirUsername, useSocial } from '../../context/SocialContext';
import { useUi } from '../../context/UiContext';
import { GENEROS } from '../../data/exemplo';
import { useNomeUsuarioNoServidor } from '../../hooks/useNomeUsuarioNoServidor';
import * as dados from '../../services/dados';
import { reduzirFoto } from '../../utils/foto';
import styles from './Auth.module.css';

const USERNAME_VALIDO = /^[a-z0-9_.]{3,20}$/;
const LIMITE_BIO = 160;
const MINIMO_ARTISTAS = 3;
const TAMANHO_MAX_FOTO = 5 * 1024 * 1024; // LRH01

function Progresso({ passo }) {
  return (
    <div className={styles.progresso}>
      <span>Passo {passo} de 3</span>
      <div className={styles.barras} aria-hidden="true">
        {[1, 2, 3].map((n) => (
          <div key={n} className={`${styles.barra} ${n <= passo ? styles.barraFeita : ''}`} />
        ))}
      </div>
    </div>
  );
}

/**
 * A2 a A4 · Onboarding em 3 passos, logo depois do cadastro:
 * 2. foto e nome de usuário · 3. bio e gêneros · 4. artistas para seguir (mínimo 3, recomendado).
 */
export function OnboardingPage({ navegar }) {
  const { usuario, atualizarSessao } = useAuth();
  const { perfil, salvarPerfil, usernameDisponivel, definirArtistasSeguidos } = useSocial();
  const { avisar } = useUi();
  const inputFoto = useRef(null);

  const [passo, setPasso] = useState(1);
  const [foto, setFoto] = useState(perfil?.foto || null);
  const [username, setUsername] = useState(perfil?.username || sugerirUsername(usuario?.nome));
  const [bio, setBio] = useState(perfil?.bio || '');
  const [generos, setGeneros] = useState(perfil?.generos || []);
  const [artistas, setArtistas] = useState([]);
  const [salvando, setSalvando] = useState(false);
  const [sugeridos, setSugeridos] = useState([]);

  // Com o servidor, artistas que existem no banco (para o POST /artistas/{id}/seguir funcionar)
  useEffect(() => {
    let ativo = true;
    dados
      .listarArtistasParaSeguir()
      .then((lista) => ativo && setSugeridos(lista))
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, []);

  // Confere no navegador (contas de exemplo) e no banco, enquanto a pessoa digita
  const noServidor = useNomeUsuarioNoServidor(username, USERNAME_VALIDO.test(username));

  if (!usuario) return null;

  const usernameErro = !USERNAME_VALIDO.test(username)
    ? 'Use de 3 a 20 letras minúsculas, números, ponto ou _.'
    : !usernameDisponivel(username) || noServidor === 'ocupado'
      ? 'Este nome de usuário já está em uso.'
      : '';

  const escolherFoto = (e) => {
    const arquivo = e.target.files?.[0];
    if (!arquivo) return;
    if (!arquivo.type.startsWith('image/')) {
      avisar('Escolha uma imagem (JPG ou PNG).', { tipo: 'erro' });
      return;
    }
    if (arquivo.size > TAMANHO_MAX_FOTO) {
      avisar('A foto precisa ter até 5 MB.', { tipo: 'erro' });
      return;
    }
    reduzirFoto(arquivo)
      .then(setFoto)
      .catch((err) => avisar(err.message, { tipo: 'erro' }));
  };

  const alternar = (lista, setLista, item) =>
    setLista(lista.includes(item) ? lista.filter((x) => x !== item) : [...lista, item]);

  const concluir = async () => {
    if (salvando) return;
    setSalvando(true);
    try {
      // Foto, @, bio e gêneros vão para o banco, para os outros verem no perfil
      const salvo = await dados.atualizarPerfil(usuario, { foto, username, bio: bio.trim(), generos });
      atualizarSessao({ ...usuario, ...salvo });
      if (artistas.length) await definirArtistasSeguidos(artistas);
    } catch (err) {
      setSalvando(false);
      // Ex.: 409 quando outra pessoa já usa este @
      avisar(err.message || 'Não deu para salvar o perfil. Tente de novo.', { tipo: 'erro' });
      if (err.status === 409 || err.status === 400) setPasso(1);
      return;
    }
    salvarPerfil({ foto, username, bio: bio.trim(), generos, onboardingConcluido: true });
    navegar('inicio');
    avisar(`Tudo pronto, ${usuario.nome.split(' ')[0]}!`);
  };

  const pular = () => {
    if (passo < 3) setPasso(passo + 1);
    else concluir();
  };

  return (
    <AuthLayout frase="Falta pouco. Vamos montar o seu Início.">
      <Progresso passo={passo} />

      {passo === 1 && (
        <>
          <h1 className={styles.titulo}>Como vão te ver</h1>
          <p className={styles.subtitulo}>Foto e nome de usuário aparecem nas suas avaliações.</p>

          <div className={styles.foto}>
            <button
              type="button"
              className={styles.fotoBotao}
              onClick={() => inputFoto.current?.click()}
              aria-label="Escolher foto de perfil"
            >
              <Avatar nome={usuario.nome} foto={foto} tamanho={120} comIniciais />
              <span className={styles.fotoIcone}>
                <Camera size={16} />
              </span>
            </button>
            <input ref={inputFoto} type="file" accept="image/*" hidden onChange={escolherFoto} />
            <span className={styles.ajuda}>JPG, PNG ou WEBP, até 5 MB.</span>
          </div>

          <div className={`${styles.campo} ${usernameErro ? styles.campoErro : ''}`}>
            <label htmlFor="onb-username">Nome de usuário</label>
            <div className={`${styles.entrada} ${styles.comPrefixo}`}>
              <span className={styles.prefixo}>@</span>
              <input
                id="onb-username"
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s/g, ''))}
                maxLength={20}
                aria-invalid={Boolean(usernameErro)}
              />
            </div>
            {usernameErro ? (
              <span className={styles.erro}>{usernameErro}</span>
            ) : (
              <span className={noServidor === 'verificando' ? styles.ajuda : styles.ok}>
                {noServidor === 'verificando' ? 'Conferindo...' : `@${username} está disponível`}
              </span>
            )}
          </div>
        </>
      )}

      {passo === 2 && (
        <>
          <h1 className={styles.titulo}>Seu gosto</h1>
          <p className={styles.subtitulo}>Os gêneros ajudam a escolher o que aparece no seu Início.</p>

          <div className={styles.form}>
            <div className={styles.campo}>
              <label htmlFor="onb-bio">Bio (opcional)</label>
              <textarea
                id="onb-bio"
                value={bio}
                maxLength={LIMITE_BIO}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Ex.: Ouço MPB no café da manhã e rock no resto do dia."
              />
              <span className={styles.contador}>
                {bio.length}/{LIMITE_BIO}
              </span>
            </div>

            <div className={styles.campo}>
              <label id="onb-generos">Gêneros favoritos</label>
              <div className={styles.chips} role="group" aria-labelledby="onb-generos">
                {GENEROS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    className={`${styles.chip} ${generos.includes(g) ? styles.chipAtivo : ''}`}
                    aria-pressed={generos.includes(g)}
                    onClick={() => alternar(generos, setGeneros, g)}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {passo === 3 && (
        <>
          <h1 className={styles.titulo}>Quem você ouve?</h1>
          <p className={styles.subtitulo}>
            Siga pelo menos {MINIMO_ARTISTAS} artistas. Dá para mudar depois.
          </p>

          <div className={styles.artistas}>
            {sugeridos.map((a) => {
              const selecionado = artistas.includes(a.id);
              return (
                <button
                  key={a.id}
                  type="button"
                  className={`${styles.artista} ${selecionado ? styles.artistaSelecionado : ''}`}
                  aria-pressed={selecionado}
                  onClick={() => alternar(artistas, setArtistas, a.id)}
                >
                  <span className={styles.artistaCapa}>
                    <Capa url={a.fotoUrl} cor={a.cor} alt="" redonda />
                    {selecionado && (
                      <span className={styles.artistaMarca}>
                        <Check size={14} strokeWidth={3} />
                      </span>
                    )}
                  </span>
                  <span className={styles.artistaNome}>{a.nome}</span>
                  <span className={styles.artistaGenero}>{a.genero}</span>
                </button>
              );
            })}
          </div>
          <p className={styles.ajuda} style={{ marginTop: 16 }}>
            {artistas.length} de {MINIMO_ARTISTAS} selecionados
          </p>
        </>
      )}

      <div className={styles.acoesOnboarding}>
        {passo > 1 ? (
          <button type="button" className="btn btn-texto" onClick={() => setPasso(passo - 1)}>
            Voltar
          </button>
        ) : (
          <button type="button" className="btn btn-texto" onClick={pular}>
            Pular
          </button>
        )}

        {passo < 3 ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setPasso(passo + 1)}
            disabled={passo === 1 && (Boolean(usernameErro) || noServidor === 'verificando')}
          >
            Continuar
          </button>
        ) : (
          <div style={{ display: 'flex', gap: 8 }}>
            {artistas.length < MINIMO_ARTISTAS && (
              <button type="button" className="btn btn-texto" onClick={pular}>
                Pular
              </button>
            )}
            <button
              type="button"
              className="btn btn-primary"
              onClick={concluir}
              disabled={artistas.length < MINIMO_ARTISTAS || salvando}
            >
              {salvando ? 'Salvando...' : 'Concluir'}
            </button>
          </div>
        )}
      </div>
    </AuthLayout>
  );
}
