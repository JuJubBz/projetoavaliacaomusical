/** Funções de texto usadas em várias telas. */

const TIPOS = {
  ALBUM: { selo: 'ÁLBUM', nome: 'Álbum' },
  MUSICA: { selo: 'MÚSICA', nome: 'Música' },
  ARTISTA: { selo: 'ARTISTA', nome: 'Artista' },
};

export const seloDoTipo = (tipo) => TIPOS[tipo]?.selo || tipo || '';
export const nomeDoTipo = (tipo) => TIPOS[tipo]?.nome || tipo || '';

/** "há 2 h", "há 3 dias"... */
export function tempoRelativo(iso) {
  if (!iso) return '';
  const segundos = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (segundos < 60) return 'agora';
  const minutos = Math.floor(segundos / 60);
  if (minutos < 60) return `há ${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `há ${horas} h`;
  const dias = Math.floor(horas / 24);
  if (dias < 30) return `há ${dias} ${dias === 1 ? 'dia' : 'dias'}`;
  return new Date(iso).toLocaleDateString('pt-BR');
}

export const dataCompleta = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR') : '');

export function iniciais(nome = '') {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return '?';
  return (partes[0][0] + (partes.length > 1 ? partes[partes.length - 1][0] : '')).toUpperCase();
}

export const ROTULOS_NOTA = ['', 'Ruim', 'Fraco', 'Ok', 'Bom', 'Excelente'];

/** Nome que aparece para os outros: o nome de exibição, ou o do cadastro se ainda não houver um. */
export const nomePublico = (u) => (u?.nomeExibicao && u.nomeExibicao.trim()) || u?.nome || '';
