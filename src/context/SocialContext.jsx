import { nomePublico } from '../utils/formatar';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { COMENTARIOS, SEGUINDO_DEMO, USUARIOS, buscarUsuarioExemplo } from '../data/exemplo';
import * as dados from '../services/dados';
import { temSessaoNaApi } from '../services/api';
import { useAuth } from './AuthContext';
import { useConexao } from '../hooks/useConexao';

/**
 * Recursos sociais: seguir pessoas e artistas, amigos, votos Útil/Não útil e
 * Concordo/Discordo e comentários.
 * Seguir (RF24 e RF25) já usa a API: com o servidor ligado, a "rede" vem do banco.
 * Votos e comentários a API ainda não tem.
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

function exigirSessaoDoServidor(usaContaApi) {
  if (!usaContaApi || !temSessaoNaApi()) {
    throw new Error('Esta ação em conteúdo do servidor exige uma conta conectada ao RiffReview.');
  }
}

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

/** Comentários mais respostas. */
const contarComentarios = (lista) => lista.reduce((total, c) => total + 1 + (c.respostas?.length || 0), 0);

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

  /* ----- rede vinda do banco (conta da API) ----- */
  // null = ainda carregando ou sem servidor: aí vale o que está salvo no navegador
  const [rede, setRede] = useState(null);
  const usaApi = Boolean(usuario && !usuario.origem);
  // Quando o servidor volta de uma queda, recarrega quem eu sigo e os meus votos
  const { versao: versaoConexao } = useConexao();
  const usuarioId = usuario?.id;

  useEffect(() => {
    setRede(null);
    if (!usaApi) return undefined;
    let ativo = true;
    dados
      .buscarRede(usuarioId)
      .then((r) => {
        if (!ativo || !r) return;
        const ids = (lista) => new Set(lista.map((item) => Number(item.id)));
        setRede({ seguindo: ids(r.seguindo), seguidores: ids(r.seguidores), artistas: ids(r.artistas) });
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [usaApi, usuarioId, versaoConexao]);

  /** Liga ou desliga um id em rede.seguindo / rede.artistas. */
  const marcarNaRede = useCallback((campo, id, ligado) => {
    setRede((r) => {
      if (!r) return r;
      const conjunto = new Set(r[campo]);
      if (ligado) conjunto.add(Number(id));
      else conjunto.delete(Number(id));
      return { ...r, [campo]: conjunto };
    });
  }, []);

  /* ----- seguir pessoas, amigos ----- */
  const segue = useCallback(
    (pessoaId) => (rede ? rede.seguindo.has(Number(pessoaId)) : Boolean(eu && estado.seguindo[eu]?.[pessoaId])),
    [rede, estado.seguindo, eu],
  );

  /** Com o banco, vem de quem me segue de verdade. Sem servidor, só a conta de demonstração tem seguidores. */
  const meSegue = useCallback(
    (pessoaId) =>
      rede
        ? rede.seguidores.has(Number(pessoaId))
        : usuario?.origem === 'exemplo' && Boolean(buscarUsuarioExemplo(pessoaId)?.segueVoce),
    [rede, usuario],
  );

  const ehAmigo = useCallback(
    (pessoaId) => Boolean(usuario) && Number(pessoaId) !== Number(usuario.id) && segue(pessoaId) && meSegue(pessoaId),
    [usuario, segue, meSegue],
  );

  /** Devolve uma Promise: com a API, a tela muda na hora e volta atrás se o servidor recusar. */
  const alternarSeguir = useCallback(
    async (pessoaId) => {
      if (!eu) return;
      if (rede) {
        const seguir = !rede.seguindo.has(Number(pessoaId));
        marcarNaRede('seguindo', pessoaId, seguir);
        try {
          await dados.seguirUsuario(pessoaId, seguir);
        } catch (erro) {
          marcarNaRede('seguindo', pessoaId, !seguir);
          throw erro;
        }
        return;
      }
      atualizar((s) => {
        s.seguindo[eu] = s.seguindo[eu] || {};
        if (s.seguindo[eu][pessoaId]) delete s.seguindo[eu][pessoaId];
        else s.seguindo[eu][pessoaId] = true;
        return s;
      });
    },
    [eu, rede, marcarNaRede, atualizar],
  );

  /** RF27 · Remove um seguidor da lista de seguidores do usuário logado. */
  const removerSeguidor = useCallback(
    async (seguidorId) => {
      if (!eu) return;
      if (rede) {
        marcarNaRede('seguidores', seguidorId, false);
        try {
          await dados.removerSeguidor(seguidorId);
        } catch (erro) {
          marcarNaRede('seguidores', seguidorId, true);
          throw erro;
        }
      }
    },
    [eu, rede, marcarNaRede],
  );

  const totalSeguindo = !eu
    ? 0
    : rede
      ? rede.seguindo.size + rede.artistas.size
      : Object.keys(estado.seguindo[eu] || {}).length + Object.keys(estado.seguindoArtistas[eu] || {}).length;

  /* ----- seguir artistas ----- */
  const segueArtista = useCallback(
    (artistaId) => (rede ? rede.artistas.has(Number(artistaId)) : Boolean(eu && estado.seguindoArtistas[eu]?.[artistaId])),
    [rede, estado.seguindoArtistas, eu],
  );

  const alternarSeguirArtista = useCallback(
    async (artistaId) => {
      if (!eu) return;
      if (rede) {
        const seguir = !rede.artistas.has(Number(artistaId));
        marcarNaRede('artistas', artistaId, seguir);
        try {
          await dados.seguirArtista(artistaId, seguir);
        } catch (erro) {
          marcarNaRede('artistas', artistaId, !seguir);
          throw erro;
        }
        return;
      }
      atualizar((s) => {
        s.seguindoArtistas[eu] = s.seguindoArtistas[eu] || {};
        if (s.seguindoArtistas[eu][artistaId]) delete s.seguindoArtistas[eu][artistaId];
        else s.seguindoArtistas[eu][artistaId] = true;
        return s;
      });
    },
    [eu, rede, marcarNaRede, atualizar],
  );

  /** Onboarding: segue os artistas escolhidos (na API, um POST por artista). */
  const definirArtistasSeguidos = useCallback(
    async (ids) => {
      if (!eu) return;
      if (usaApi) {
        await Promise.all(ids.map((id) => dados.seguirArtista(id, true)));
        ids.forEach((id) => marcarNaRede('artistas', id, true));
        return;
      }
      atualizar((s) => {
        s.seguindoArtistas[eu] = Object.fromEntries(ids.map((id) => [id, true]));
        return s;
      });
    },
    [eu, usaApi, marcarNaRede, atualizar],
  );

  /* ----- votos e comentários da API (RF19 a RF23) ----- */
  // Avaliações de exemplo continuam no navegador; as do banco usam a API
  const daApi = (avaliacao) => !avaliacao?.exemplo;
  const [meusVotos, setMeusVotos] = useState({}); // { [avaliacaoId]: { util, concordo } }
  const [placares, setPlacares] = useState({}); // placar mais novo que o do feed, depois de votar
  const [comentariosApi, setComentariosApi] = useState({}); // { [avaliacaoId]: lista }, carregada ao abrir o card

  useEffect(() => {
    setMeusVotos({});
    if (!usaApi) return undefined;
    let ativo = true;
    dados
      .buscarMeusVotos()
      .then((mapa) => ativo && mapa && setMeusVotos(mapa))
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [usaApi, usuarioId, versaoConexao]);

  /* ----- votos ----- */
  const votoDe = useCallback(
    (avaliacao) => {
      if (!eu) return {};
      if (daApi(avaliacao)) return meusVotos[avaliacao.id] || {};
      return estado.votos[eu]?.[chaveAvaliacao(avaliacao)] || {};
    },
    [estado.votos, eu, meusVotos],
  );

  /**
   * grupo: 'util' (Útil / Não útil) ou 'concordo' (Concordo / Discordo). Clicar de novo desfaz.
   * Na API: a tela muda na hora, o placar oficial chega na resposta e, se der erro, volta atrás.
   */
  const votar = useCallback(
    async (avaliacao, grupo, valor) => {
      if (!eu) return;
      if (daApi(avaliacao)) {
        exigirSessaoDoServidor(usaApi);
        const id = avaliacao.id;
        const anterior = meusVotos[id] || {};
        const novo = anterior[grupo] === valor ? null : valor;
        const placarAnterior = placares[id];
        // Placar provisório: tira o voto antigo e soma o novo
        const base = placarAnterior || { util: avaliacao.util || 0, naoUtil: avaliacao.naoUtil || 0, concordo: avaliacao.concordo || 0, discordo: avaliacao.discordo || 0 };
        const provisorio = { ...base };
        if (anterior[grupo]) provisorio[anterior[grupo]] = Math.max(0, provisorio[anterior[grupo]] - 1);
        if (novo) provisorio[novo] += 1;
        setMeusVotos((m) => ({ ...m, [id]: { ...anterior, [grupo]: novo } }));
        setPlacares((p) => ({ ...p, [id]: provisorio }));
        try {
          const resposta = await dados.votar(id, grupo, novo);
          setMeusVotos((m) => ({ ...m, [id]: resposta.meu }));
          setPlacares((p) => ({ ...p, [id]: resposta.contagem }));
        } catch (erro) {
          setMeusVotos((m) => ({ ...m, [id]: anterior }));
          setPlacares((p) => ({ ...p, [id]: placarAnterior }));
          throw erro;
        }
        return;
      }
      const chave = chaveAvaliacao(avaliacao);
      atualizar((s) => {
        s.votos[eu] = s.votos[eu] || {};
        const atual = s.votos[eu][chave] || {};
        atual[grupo] = atual[grupo] === valor ? null : valor;
        s.votos[eu][chave] = atual;
        return s;
      });
    },
    [eu, meusVotos, placares, atualizar, usaApi],
  );

  const contagens = useCallback(
    (avaliacao) => {
      if (daApi(avaliacao)) {
        // O placar da API já inclui o meu voto: não soma +1
        const placar = placares[avaliacao.id] || avaliacao;
        const lista = comentariosApi[avaliacao.id];
        return {
          util: placar.util || 0,
          naoUtil: placar.naoUtil || 0,
          concordo: placar.concordo || 0,
          discordo: placar.discordo || 0,
          comentarios: lista ? contarComentarios(lista) : avaliacao.comentarios || 0,
        };
      }
      const voto = votoDe(avaliacao);
      const comentarios = estado.comentarios[chaveAvaliacao(avaliacao)] || [];
      return {
        util: (avaliacao.util || 0) + (voto.util === 'util' ? 1 : 0),
        naoUtil: (avaliacao.naoUtil || 0) + (voto.util === 'naoUtil' ? 1 : 0),
        concordo: (avaliacao.concordo || 0) + (voto.concordo === 'concordo' ? 1 : 0),
        discordo: (avaliacao.discordo || 0) + (voto.concordo === 'discordo' ? 1 : 0),
        comentarios: contarComentarios(comentarios),
      };
    },
    [votoDe, estado.comentarios, placares, comentariosApi],
  );

  /* ----- comentários ----- */
  const comentariosDe = useCallback(
    (avaliacao) =>
      daApi(avaliacao) ? comentariosApi[avaliacao.id] || [] : estado.comentarios[chaveAvaliacao(avaliacao)] || [],
    [estado.comentarios, comentariosApi],
  );

  /** Busca os comentários na API ao abrir o card (os de exemplo já estão no navegador). */
  const carregarComentarios = useCallback(async (avaliacao) => {
    if (!daApi(avaliacao)) return;
    const lista = await dados.listarComentarios(avaliacao.id);
    setComentariosApi((c) => ({ ...c, [avaliacao.id]: lista }));
  }, []);

  /** Troca a lista de comentários de uma avaliação da API. */
  const mudarComentariosApi = useCallback((avaliacaoId, fn) => {
    setComentariosApi((c) => ({ ...c, [avaliacaoId]: fn(c[avaliacaoId] || []) }));
  }, []);

  /** Aplica fn no comentário (ou resposta) com esse id. */
  const mudarComentario = (lista, comentarioId, fn) =>
    lista.map((c) =>
      c.id === comentarioId ? fn(c) : { ...c, respostas: c.respostas.map((r) => (r.id === comentarioId ? fn(r) : r)) },
    );

  const comentar = useCallback(
    async (avaliacao, texto, respondendoA = null) => {
      if (!usuario) return null;
      if (daApi(avaliacao)) {
        exigirSessaoDoServidor(usaApi);
        const novo = await dados.comentar(avaliacao.id, texto, respondendoA);
        mudarComentariosApi(avaliacao.id, (lista) =>
          novo.respostaA
            ? lista.map((c) => (c.id === novo.respostaA ? { ...c, respostas: [...c.respostas, novo] } : c))
            : [novo, ...lista],
        );
        return novo;
      }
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
    [usuario, perfil, atualizar, mudarComentariosApi, usaApi],
  );

  const editarComentario = useCallback(
    async (avaliacao, comentarioId, texto) => {
      if (daApi(avaliacao)) {
        exigirSessaoDoServidor(usaApi);
        const salvo = await dados.editarComentario(comentarioId, texto);
        mudarComentariosApi(avaliacao.id, (lista) =>
          mudarComentario(lista, comentarioId, (c) => ({ ...c, texto: salvo.texto, editado: true })),
        );
        return;
      }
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
    [atualizar, mudarComentariosApi, usaApi],
  );

  const excluirComentario = useCallback(
    async (avaliacao, comentarioId) => {
      const tirar = (lista) =>
        lista.filter((c) => c.id !== comentarioId).map((c) => ({ ...c, respostas: c.respostas.filter((r) => r.id !== comentarioId) }));
      if (daApi(avaliacao)) {
        exigirSessaoDoServidor(usaApi);
        await dados.excluirComentario(comentarioId);
        mudarComentariosApi(avaliacao.id, tirar);
        return;
      }
      const chave = chaveAvaliacao(avaliacao);
      atualizar((s) => {
        s.comentarios[chave] = tirar(s.comentarios[chave] || []);
        return s;
      });
    },
    [atualizar, mudarComentariosApi, usaApi],
  );

  /** comentario: o objeto do comentário (os da API sabem se eu curti; os de exemplo ficam no navegador). */
  const curtiuComentario = useCallback(
    (comentario) => (comentario.daApi ? comentario.curtido : Boolean(eu && estado.curtidasComentario[eu]?.[comentario.id])),
    [estado.curtidasComentario, eu],
  );

  const curtirComentario = useCallback(
    async (comentario) => {
      if (!eu) return;
      if (comentario.daApi) {
        exigirSessaoDoServidor(usaApi);
        const curtir = !comentario.curtido;
        const marcar = (valor) =>
          mudarComentariosApi(comentario.avaliacaoId, (lista) =>
            mudarComentario(lista, comentario.id, (c) => ({ ...c, curtido: valor })),
          );
        marcar(curtir);
        try {
          const r = await dados.curtirComentario(comentario.id, curtir);
          // A tela soma +1 quando "curtido": guarda o total sem a minha curtida
          mudarComentariosApi(comentario.avaliacaoId, (lista) =>
            mudarComentario(lista, comentario.id, (c) => ({ ...c, curtido: r.curtidoPorMim, curtidas: r.curtidas - (r.curtidoPorMim ? 1 : 0) })),
          );
        } catch (erro) {
          marcar(!curtir);
          throw erro;
        }
        return;
      }
      atualizar((s) => {
        s.curtidasComentario[eu] = s.curtidasComentario[eu] || {};
        if (s.curtidasComentario[eu][comentario.id]) delete s.curtidasComentario[eu][comentario.id];
        else s.curtidasComentario[eu][comentario.id] = true;
        return s;
      });
    },
    [eu, atualizar, mudarComentariosApi, usaApi],
  );

  const valor = {
    perfil,
    salvarPerfil,
    usernameDisponivel,
    segue,
    meSegue,
    ehAmigo,
    alternarSeguir,
    removerSeguidor,
    totalSeguindo,
    segueArtista,
    alternarSeguirArtista,
    definirArtistasSeguidos,
    votoDe,
    votar,
    contagens,
    comentariosDe,
    carregarComentarios,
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
