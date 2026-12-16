/**
 * Camada de comunicação HTTP com o backend Java (Spring Boot em http://localhost:8080).
 * Todas as requisições passam pela função request() para padronizar headers e erros (ApiError).
 */

const API_BASE_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:8080/api');
const CHAVE_TOKEN = 'riffreview_token';

/** Evento disparado quando a API recusa o token (expirou ou é inválido). O AuthContext escuta. */
export const EVENTO_SESSAO_EXPIRADA = 'riffreview:sessao-expirada';

function lerToken() {
  try {
    return localStorage.getItem(CHAVE_TOKEN);
  } catch {
    return null;
  }
}

/** true quando há uma sessão da API (alguém entrou com uma conta do banco). */
export function temSessaoNaApi() {
  return Boolean(lerToken());
}

/** Guarda (ou apaga, com null) o token JWT recebido no login. */
export function definirToken(token) {
  try {
    if (token) localStorage.setItem(CHAVE_TOKEN, token);
    else localStorage.removeItem(CHAVE_TOKEN);
  } catch {
    // Sem localStorage: o login vale só até recarregar a página
  }
}

/** Endereço do servidor sem o "/api" (ex.: http://localhost:8080), para montar o link das imagens. */
export const ORIGEM_API = API_BASE_URL.replace(/\/api\/?$/, '');

/**
 * API e banco estão prontos? Só uma resposta de sucesso conta; falha de rede, erro HTTP ou
 * demora de mais de 5 s mantêm o modo de exemplo. Não passa pelo request() de propósito,
 * para não mexer no token nem disparar "sessão expirada".
 */
export async function servidorResponde() {
  const controle = new AbortController();
  const limite = setTimeout(() => controle.abort(), 5000);
  try {
    const response = await fetch(`${API_BASE_URL}/status`, { cache: 'no-store', signal: controle.signal });
    return response.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(limite);
  }
}

async function request(endpoint, options = {}, incluirCabecalhos = false) {
  const token = lerToken();
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        // FormData (upload) define o próprio Content-Type, com o "boundary"
        ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        // Token JWT nas rotas que gravam dados (RNF10)
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });
  } catch {
    // O fetch nem chegou ao servidor. Sem "status": é assim que o dados.js reconhece falta de conexão
    throw new Error('Sem conexão com o servidor. Tente de novo em instantes.');
  }

  // 401 = sem token, ou token vencido: a sessão local não vale mais
  if (response.status === 401) {
    definirToken(null);
    window.dispatchEvent(new Event(EVENTO_SESSAO_EXPIRADA));
  }

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = data?.message || `Erro na requisição (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    error.details = data?.errors || [];
    throw error;
  }

  if (!incluirCabecalhos) return data;
  return { data, headers: Object.fromEntries(response.headers.entries()) };
}

export const api = {
  // === Avaliações (Cards) ===
  listarAvaliacoes: (filtros = {}, page = 0, size = 20) => {
    const params = new URLSearchParams();
    if (filtros.tipo) params.set('tipo', filtros.tipo);
    if (filtros.genero) params.set('genero', filtros.genero);
    if (filtros.notaMin) params.set('notaMin', filtros.notaMin);
    if (filtros.ordem) params.set('ordem', filtros.ordem);
    params.set('page', page);
    params.set('size', size);
    const query = params.toString() ? `?${params.toString()}` : '';
    return request(`/avaliacoes${query}`);
  },
  listarAvaliacoesPagina: async (filtros = {}, page = 0, size = 20) => {
    const params = new URLSearchParams();
    if (filtros.tipo) params.set('tipo', filtros.tipo);
    if (filtros.genero) params.set('genero', filtros.genero);
    if (filtros.notaMin) params.set('notaMin', filtros.notaMin);
    if (filtros.ordem) params.set('ordem', filtros.ordem);
    // Busca: título, artista ou texto, com o que é diretamente da obra/artista primeiro
    if (filtros.q) params.set('q', filtros.q);
    params.set('page', page);
    params.set('size', size);
    const resposta = await request(`/avaliacoes?${params.toString()}`, {}, true);
    return {
      itens: resposta.data || [],
      temProxima: resposta.headers['x-has-next'] === 'true',
      total: Number(resposta.headers['x-total-elements'] || 0),
    };
  },
  buscarAvaliacaoPorId: (id) => request(`/avaliacoes/${id}`),
  listarAvaliacoesPorAutor: (autorId, page = 0, size = 20) => request(`/avaliacoes/autor/${autorId}?page=${page}&size=${size}`),
  listarAvaliacoesPorAutorPagina: async (autorId, page = 0, size = 20) => {
    const resposta = await request(`/avaliacoes/autor/${autorId}?page=${page}&size=${size}`, {}, true);
    return {
      itens: resposta.data || [],
      temProxima: resposta.headers['x-has-next'] === 'true',
      total: Number(resposta.headers['x-total-elements'] || 0),
    };
  },
  listarAvaliacoesPorObra: (obraId, page = 0, size = 20, ordem = 'recentes') =>
    request(`/avaliacoes/obra/${obraId}?page=${page}&size=${size}&ordem=${encodeURIComponent(ordem)}`),
  listarAvaliacoesPorObraPagina: async (obraId, page = 0, size = 20, ordem = 'recentes') => {
    const resposta = await request(`/avaliacoes/obra/${obraId}?page=${page}&size=${size}&ordem=${encodeURIComponent(ordem)}`, {}, true);
    return {
      itens: resposta.data || [],
      temProxima: resposta.headers['x-has-next'] === 'true',
      total: Number(resposta.headers['x-total-elements'] || 0),
    };
  },
  listarAvaliacoesPorArtistaPagina: async (artistaId, page = 0, size = 20) => {
    const resposta = await request(`/avaliacoes/artista/${artistaId}?page=${page}&size=${size}`, {}, true);
    return {
      itens: resposta.data || [],
      temProxima: resposta.headers['x-has-next'] === 'true',
      total: Number(resposta.headers['x-total-elements'] || 0),
    };
  },
  criarAvaliacao: (payload) =>
    request('/avaliacoes', { method: 'POST', body: JSON.stringify(payload) }),
  // O autor sai do token: não vai mais na URL nem no corpo
  atualizarAvaliacao: (payload) =>
    request('/avaliacoes', { method: 'PUT', body: JSON.stringify(payload) }),
  curtirAvaliacao: (id) =>
    request(`/avaliacoes/${id}/curtir`, { method: 'POST' }),
  excluirAvaliacao: (id) => request(`/avaliacoes/${id}`, { method: 'DELETE' }),

  // === Obras (Músicas / Álbuns) ===
  listarObras: () => request('/obras'),
  buscarObraPorId: (id) => request(`/obras/${id}`),
  buscarObraDetalhe: (id, ordem = 'recentes', page = 0, size = 20) =>
    request(`/obras/${id}/detalhe?ordem=${encodeURIComponent(ordem)}&page=${page}&size=${size}`),

  // === Artistas (Perfil do Artista) ===
  listarArtistas: () => request('/artistas'),
  buscarArtistaDetalhe: (id, page = 0, size = 20) => request(`/artistas/${id}?page=${page}&size=${size}`),

  // === Busca Global ===
  buscar: (termo) => request(`/busca?q=${encodeURIComponent(termo || '')}`),

  // === Integração Deezer ===
  buscarDeezer: (termo, tipo = '') => {
    const params = new URLSearchParams();
    params.set('q', termo || '');
    if (tipo) params.set('tipo', tipo);
    return request(`/deezer/buscar?${params.toString()}`);
  },
  importarObraDeezer: (deezerItem) =>
    request('/deezer/importar', { method: 'POST', body: JSON.stringify(deezerItem) }),
  importarArtistaDeezer: (deezerItem) =>
    request('/deezer/importar-artista', { method: 'POST', body: JSON.stringify(deezerItem) }),

  // === Seguir pessoas e artistas (RF24 e RF25). Gravar exige token ===
  /** Devolve { seguindo, seguidores, artistas } do usuário. */
  buscarRede: (usuarioId) => request(`/usuarios/${usuarioId}/rede`),
  seguirUsuario: (id) => request(`/usuarios/${id}/seguir`, { method: 'POST' }),
  deixarDeSeguirUsuario: (id) => request(`/usuarios/${id}/seguir`, { method: 'DELETE' }),
  removerSeguidor: (seguidorId) => request(`/usuarios/me/seguidores/${seguidorId}`, { method: 'DELETE' }),
  seguirArtista: (id) => request(`/artistas/${id}/seguir`, { method: 'POST' }),
  deixarDeSeguirArtista: (id) => request(`/artistas/${id}/seguir`, { method: 'DELETE' }),

  // === Votos e comentários (RF19 a RF23). Gravar exige token ===
  /** tipo: UTIL (like) ou NAO_UTIL (dislike). Devolve o placar da avaliação. */
  votar: (avaliacaoId, tipo) =>
    request(`/avaliacoes/${avaliacaoId}/voto`, { method: 'PUT', body: JSON.stringify({ tipo }) }),
  /** grupo: UTILIDADE (like/dislike). */
  removerVoto: (avaliacaoId, grupo) => request(`/avaliacoes/${avaliacaoId}/voto/${grupo}`, { method: 'DELETE' }),
  meusVotos: () => request('/usuarios/me/votos'),
  listarComentarios: (avaliacaoId) => request(`/avaliacoes/${avaliacaoId}/comentarios`),
  comentar: (avaliacaoId, texto, respostaA = null) =>
    request(`/avaliacoes/${avaliacaoId}/comentarios`, { method: 'POST', body: JSON.stringify({ texto, respostaA }) }),
  editarComentario: (id, texto) => request(`/comentarios/${id}`, { method: 'PUT', body: JSON.stringify({ texto }) }),
  excluirComentario: (id) => request(`/comentarios/${id}`, { method: 'DELETE' }),
  curtirComentario: (id) => request(`/comentarios/${id}/curtir`, { method: 'POST' }),
  descurtirComentario: (id) => request(`/comentarios/${id}/curtir`, { method: 'DELETE' }),

  // === Imagens (LRH01: até 5 MB). Devolve { id, url, tipoConteudo, tamanho } ===
  enviarImagem: (arquivo, nome = 'imagem.jpg') => {
    const corpo = new FormData();
    corpo.append('arquivo', arquivo, nome);
    return request('/imagens', { method: 'POST', body: corpo });
  },

  // === Gerenciar conta (RF07). Tudo exige token e a senha atual ===
  /** Troca o nome do cadastro (confirma com a senha). */
  alterarNome: (novoNome, senhaAtual) =>
    request('/usuarios/me/nome', { method: 'PUT', body: JSON.stringify({ novoNome, senhaAtual }) }),
  /** Troca de e-mail, passo 1: confere a senha e manda um código para o novo endereço. O e-mail ainda não muda. */
  solicitarTrocaEmail: (novoEmail, senhaAtual) =>
    request('/usuarios/me/email/codigo', { method: 'POST', body: JSON.stringify({ novoEmail, senhaAtual }) }),
  /** Troca de e-mail, passo 2: com o código certo, o e-mail muda. Devolve o usuário atualizado. */
  confirmarTrocaEmail: (novoEmail, codigo) =>
    request('/usuarios/me/email/confirmar', { method: 'POST', body: JSON.stringify({ novoEmail, codigo }) }),
  alterarSenha: (senhaAtual, novaSenha) =>
    request('/usuarios/me/senha', { method: 'PUT', body: JSON.stringify({ senhaAtual, novaSenha }) }),
  excluirConta: (senha) => request('/usuarios/me', { method: 'DELETE', body: JSON.stringify({ senha }) }),

  // === Usuários / Perfil Pessoal e Login (BCrypt) ===
  listarUsuarios: () => request('/usuarios'),
  /** Devolve { nomeUsuario, disponivel }. Com token, o @ da própria pessoa conta como disponível. */
  nomeUsuarioDisponivel: (valor) => request(`/usuarios/nome-usuario/disponivel?valor=${encodeURIComponent(valor)}`),
  /** Perfil público (sem e-mail e sem o nome do cadastro). */
  buscarUsuarioPorId: (id) => request(`/usuarios/${id}`),
  /** Dados completos do usuário logado. Exige token. */
  buscarMeuPerfil: () => request('/usuarios/me'),
  cadastrarUsuario: (payload) =>
    request('/usuarios', { method: 'POST', body: JSON.stringify(payload) }),
  atualizarUsuario: (payload) =>
    request('/usuarios', { method: 'PUT', body: JSON.stringify(payload) }),
  /** Devolve { token, tipo, expiraEmSegundos, usuario }. */
  login: (payload) =>
    request('/usuarios/login', { method: 'POST', body: JSON.stringify(payload) }),

  /* ---------- códigos por e-mail ---------- */

  /** Envia o código que confirma o e-mail do cadastro. Devolve { mensagem, reenvioEmSegundos, expiraEmMinutos }. */
  enviarCodigoCadastro: (email) =>
    request('/auth/cadastro/codigo', { method: 'POST', body: JSON.stringify({ email }) }),
  /** Recuperação de senha: a resposta é a mesma, tenha ou não conta com o e-mail. */
  solicitarCodigoSenha: (email) =>
    request('/auth/senha/codigo', { method: 'POST', body: JSON.stringify({ email }) }),
  /** Código certo devolve { tokenRedefinicao, expiraEmMinutos }. */
  verificarCodigoSenha: (email, codigo) =>
    request('/auth/senha/verificar', { method: 'POST', body: JSON.stringify({ email, codigo }) }),
  redefinirSenha: (email, tokenRedefinicao, novaSenha) =>
    request('/auth/senha/redefinir', {
      method: 'POST',
      body: JSON.stringify({ email, tokenRedefinicao, novaSenha }),
    }),
};
