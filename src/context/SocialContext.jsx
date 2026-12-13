import { nomePublico } from '../utils/formatar';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { COMENTARIOS, SEGUINDO_DEMO, USUARIOS, buscarUsuarioExemplo } from '../data/exemplo';
import { useAuth } from './AuthContext';

/**
 * Recursos sociais que a API ainda não tem: seguir pessoas e artistas, amigos,
 * votos Útil/Não útil e Concordo/Discordo e comentários.
 * Por enquanto ficam salvos no navegador (localStorage). Quando o back-end tiver
 * esses endpoints, basta trocar as funções deste arquivo por chamadas à API.
 * O @, a foto e os gêneros já ficam no banco: vêm da sessão (usuario) e só caem
 * no que está salvo aqui quando a API não mandou (modo de exemplo ou sessão antiga).
 */

const CHAVE = 'riffreview_social_v1';
const SocialContext = createContext(null);

/** Separa dados de exemplo e da API, que podem ter o mesmo id. */
export const chaveUsuario = (u) => (u ? `${u.origem || 'api'}:${u.id}` : null);
export const chaveAvaliacao = (a) => `${a.exemplo ? 'ex' : 'api'}:${a.id}`;

function estadoInicial() {
  const comentarios = {};
  Object.entries(COMENTARIOS).forEach(([avId, lista]) => {
    comentarios[`ex:${avId}`] = lista.map(function copiar(c) {
      const autor = buscarUsuarioExemplo(c.autorId);
      return {
        ...c,
        autorNome: autor.nome,
        autorUsername: autor.username,
        autorCor: autor.cor,
        autorExemplo: true,
        respostas: (c.respostas || []).map(copiar),
      };
    });
  });
  return {
    comentarios,
    curtidasComentario: {},
    votos: {},
    seguindo: { 'exemplo:1': Object.fromEntries(SEGUINDO_DEMO.map((id) => [id, true])) },
    seguindoArtistas: {},
    perfis: {
      'exemplo:1': {
        username: 'marinasouza',
        bio: USUARIOS[0].bio,
        generos: USUARIOS[0].generos,
        onboardingConcluido: true,
      },
    },
  };
}

function lerEstado() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE));
    return salvo || estadoInicial();
  } catch {
    return estadoInicial();
  }
}

/** Gera um nome de usuário a partir do nome: "Marina Souza" → "marinasouza". */
export function sugerirUsername(nome = '') {
  return nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 20);
}

let proximoId = Date.now();

export function SocialProvider({ children }) {
  const { usuario } = useAuth();
  const [estado, setEstado] = useState(lerEstado);
  const eu = chaveUsuario(usuario);

  useEffect(() => {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(estado));
    } catch {
      // Sem espaço (ex.: foto grande): segue funcionando só nesta sessão
    }
  }, [estado]);

  const atualizar = useCallback((fn) => setEstado((anterior) => fn(structuredClone(anterior))), []);

  /* ----- perfil e onboarding ----- */
  const perfil = useMemo(() => {
    if (!eu) return null;
    const local = estado.perfis[eu] || {};
    const doServidor = {};
    ['username', 'foto', 'generos'].forEach((campo) => {
      if (usuario[campo] !== undefined) doServidor[campo] = usuario[campo];
    });
    return { ...local, ...doServidor };
  }, [estado.perfis, eu, usuario]);

  /** usuarioAlvo: usado logo após o cadastro, quando o contexto ainda não trocou de usuário. */
  const salvarPerfil = useCallback(
    (mudancas, usuarioAlvo = null) => {
      const chave = usuarioAlvo ? chaveUsuario(usuarioAlvo) : eu;
      if (!chave) return;
      atualizar((s) => {
        s.perfis[chave] = { ...(s.perfis[chave] || {}), ...mudancas };
        return s;
      });
    },
    [eu, atualizar],
  );

  const usernameDisponivel = useCallback(
    (username) => {
      const usadosExemplo = USUARIOS.map((u) => u.username);
      const usadosLocais = Object.entries(estado.perfis)
        .filter(([chave]) => chave !== eu)
        .map(([, p]) => p.username);
      return ![...usadosExemplo, ...usadosLocais].includes(username) || perfil?.username === username;
    },
    [estado.perfis, eu, perfil],
  );

  /* ----- seguir pessoas, amigos ----- */
  const segue = useCallback((pessoaId) => Boolean(eu && estado.seguindo[eu]?.[pessoaId]), [estado.seguindo, eu]);

  /** Só a conta de demonstração tem seguidores de exemplo. */
  const meSegue = useCallback(
    (pessoaId) => usuario?.origem === 'exemplo' && Boolean(buscarUsuarioExemplo(pessoaId)?.segueVoce),
    [usuario],
  );

  const ehAmigo = useCallback(
    (pessoaId) => Boolean(usuario) && Number(pessoaId) !== Number(usuario.id) && segue(pessoaId) && meSegue(pessoaId),
    [usuario, segue, meSegue],
  );

  const alternarSeguir = useCallback(
    (pessoaId) => {
      if (!eu) return;
      atualizar((s) => {
        s.seguindo[eu] = s.seguindo[eu] || {};
        if (s.seguindo[eu][pessoaId]) delete s.seguindo[eu][pessoaId];
        else s.seguindo[eu][pessoaId] = true;
        return s;
      });
    },
    [eu, atualizar],
  );

  const totalSeguindo = eu ? Object.keys(estado.seguindo[eu] || {}).length + Object.keys(estado.seguindoArtistas[eu] || {}).length : 0;

  /* ----- seguir artistas ----- */
  const segueArtista = useCallback(
    (artistaId) => Boolean(eu && estado.seguindoArtistas[eu]?.[artistaId]),
    [estado.seguindoArtistas, eu],
  );

  const definirArtistasSeguidos = useCallback(
    (ids) => {
      if (!eu) return;
      atualizar((s) => {
        s.seguindoArtistas[eu] = Object.fromEntries(ids.map((id) => [id, true]));
        return s;
      });
    },
    [eu, atualizar],
  );

  /* ----- votos ----- */
  const votoDe = useCallback(
    (avaliacao) => (eu ? estado.votos[eu]?.[chaveAvaliacao(avaliacao)] || {} : {}),
    [estado.votos, eu],
  );

  /** grupo: 'util' (Útil / Não útil) ou 'concordo' (Concordo / Discordo). Clicar de novo desfaz. */
  const votar = useCallback(
    (avaliacao, grupo, valor) => {
      if (!eu) return;
      const chave = chaveAvaliacao(avaliacao);
      atualizar((s) => {
        s.votos[eu] = s.votos[eu] || {};
        const atual = s.votos[eu][chave] || {};
        atual[grupo] = atual[grupo] === valor ? null : valor;
        s.votos[eu][chave] = atual;
        return s;
      });
    },
    [eu, atualizar],
  );

  const contagens = useCallback(
    (avaliacao) => {
      const voto = votoDe(avaliacao);
      const comentarios = estado.comentarios[chaveAvaliacao(avaliacao)] || [];
      return {
        util: (avaliacao.util || 0) + (voto.util === 'util' ? 1 : 0),
        naoUtil: (avaliacao.naoUtil || 0) + (voto.util === 'naoUtil' ? 1 : 0),
        concordo: (avaliacao.concordo || 0) + (voto.concordo === 'concordo' ? 1 : 0),
        discordo: (avaliacao.discordo || 0) + (voto.concordo === 'discordo' ? 1 : 0),
        comentarios: comentarios.reduce((total, c) => total + 1 + (c.respostas?.length || 0), 0),
      };
    },
    [votoDe, estado.comentarios],
  );

  /* ----- comentários ----- */
  const comentariosDe = useCallback(
    (avaliacao) => estado.comentarios[chaveAvaliacao(avaliacao)] || [],
    [estado.comentarios],
  );

  const comentar = useCallback(
    (avaliacao, texto, respondendoA = null) => {
      if (!usuario) return null;
      const novo = {
        id: proximoId++,
        autorId: usuario.id,
        autorNome: nomePublico(usuario),
        autorUsername: perfil?.username || sugerirUsername(usuario.nome),
        autorCor: '#14532d',
        autorFoto: perfil?.foto || null,
        autorExemplo: usuario.origem === 'exemplo',
        texto,
        curtidas: 0,
        criadoEm: new Date().toISOString(),
        editado: false,
        respostas: [],
      };
      const chave = chaveAvaliacao(avaliacao);
      atualizar((s) => {
        const lista = s.comentarios[chave] || [];
        if (respondendoA) {
          const pai = lista.find((c) => c.id === respondendoA);
          if (pai) pai.respostas.push(novo);
        } else {
          lista.unshift(novo);
        }
        s.comentarios[chave] = lista;
        return s;
      });
      return novo;
    },
    [usuario, perfil, atualizar],
  );

  const editarComentario = useCallback(
    (avaliacao, comentarioId, texto) => {
      const chave = chaveAvaliacao(avaliacao);
      atualizar((s) => {
        (s.comentarios[chave] || []).forEach((c) => {
          [c, ...c.respostas].forEach((item) => {
            if (item.id === comentarioId) {
              item.texto = texto;
              item.editado = true;
            }
          });
        });
        return s;
      });
    },
    [atualizar],
  );

  const excluirComentario = useCallback(
    (avaliacao, comentarioId) => {
      const chave = chaveAvaliacao(avaliacao);
      atualizar((s) => {
        s.comentarios[chave] = (s.comentarios[chave] || [])
          .filter((c) => c.id !== comentarioId)
          .map((c) => ({ ...c, respostas: c.respostas.filter((r) => r.id !== comentarioId) }));
        return s;
      });
    },
    [atualizar],
  );

  const curtiuComentario = useCallback(
    (comentarioId) => Boolean(eu && estado.curtidasComentario[eu]?.[comentarioId]),
    [estado.curtidasComentario, eu],
  );

  const curtirComentario = useCallback(
    (comentarioId) => {
      if (!eu) return;
      atualizar((s) => {
        s.curtidasComentario[eu] = s.curtidasComentario[eu] || {};
        if (s.curtidasComentario[eu][comentarioId]) delete s.curtidasComentario[eu][comentarioId];
        else s.curtidasComentario[eu][comentarioId] = true;
        return s;
      });
    },
    [eu, atualizar],
  );

  const valor = {
    perfil,
    salvarPerfil,
    usernameDisponivel,
    segue,
    meSegue,
    ehAmigo,
    alternarSeguir,
    totalSeguindo,
    segueArtista,
    definirArtistasSeguidos,
    votoDe,
    votar,
    contagens,
    comentariosDe,
    comentar,
    editarComentario,
    excluirComentario,
    curtiuComentario,
    curtirComentario,
  };

  return <SocialContext.Provider value={valor}>{children}</SocialContext.Provider>;
}

export function useSocial() {
  const ctx = useContext(SocialContext);
  if (!ctx) throw new Error('useSocial deve ser usado dentro de SocialProvider');
  return ctx;
}
