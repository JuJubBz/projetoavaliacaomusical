/**
 * Camada de comunicação HTTP com o backend Java (Spring Boot em http://localhost:8080).
 * Todas as requisições passam pela função request() para padronizar headers e erros (ApiError).
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

async function request(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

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

  return data;
}

export const api = {
  // === Avaliações (Cards) ===
  listarAvaliacoes: (filtros = {}) => {
    const params = new URLSearchParams();
    if (filtros.tipo) params.set('tipo', filtros.tipo);
    if (filtros.genero) params.set('genero', filtros.genero);
    if (filtros.notaMin) params.set('notaMin', filtros.notaMin);
    if (filtros.ordem) params.set('ordem', filtros.ordem);
    const query = params.toString() ? `?${params.toString()}` : '';
    return request(`/avaliacoes${query}`);
  },
  buscarAvaliacaoPorId: (id) => request(`/avaliacoes/${id}`),
  listarAvaliacoesPorAutor: (autorId) => request(`/avaliacoes/autor/${autorId}`),
  listarAvaliacoesPorObra: (obraId) => request(`/avaliacoes/obra/${obraId}`),
  criarAvaliacao: (payload) =>
    request('/avaliacoes', { method: 'POST', body: JSON.stringify(payload) }),
  atualizarAvaliacao: (payload, autorId) => {
    const query = autorId ? `?autorId=${autorId}` : '';
    return request(`/avaliacoes${query}`, { method: 'PUT', body: JSON.stringify(payload) });
  },
  curtirAvaliacao: (id) =>
    request(`/avaliacoes/${id}/curtir`, { method: 'POST' }),
  excluirAvaliacao: (id, autorId) => {
    const query = autorId ? `?autorId=${autorId}` : '';
    return request(`/avaliacoes/${id}${query}`, { method: 'DELETE' });
  },

  // === Obras (Músicas / Álbuns) ===
  listarObras: () => request('/obras'),
  buscarObraPorId: (id) => request(`/obras/${id}`),
  buscarObraDetalhe: (id, ordem = 'recentes') =>
    request(`/obras/${id}/detalhe?ordem=${encodeURIComponent(ordem)}`),
  cadastrarObraManual: (payload) =>
    request('/obras/manual', { method: 'POST', body: JSON.stringify(payload) }),

  // === Artistas (Perfil do Artista) ===
  listarArtistas: () => request('/artistas'),
  buscarArtistaDetalhe: (id) => request(`/artistas/${id}`),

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

  // === Usuários / Perfil Pessoal e Login (BCrypt) ===
  listarUsuarios: () => request('/usuarios'),
  buscarUsuarioPorId: (id) => request(`/usuarios/${id}`),
  cadastrarUsuario: (payload) =>
    request('/usuarios', { method: 'POST', body: JSON.stringify(payload) }),
  atualizarUsuario: (payload) =>
    request('/usuarios', { method: 'PUT', body: JSON.stringify(payload) }),
  login: (payload) =>
    request('/usuarios/login', { method: 'POST', body: JSON.stringify(payload) }),
};
