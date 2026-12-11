/**
 * Dados de exemplo do RiffReview.
 *
 * São usados quando o back-end não responde e nas funções que a API ainda não tem
 * (seguir, amigos, comentários, votos Concordo/Discordo, onboarding).
 * Os nomes, textos e cores são os mesmos das telas do Figma.
 * Quando a API ganhar esses recursos, basta trocar as chamadas em services/dados.js.
 */

const DIA = 24 * 60 * 60 * 1000;
const agora = Date.now();
const atras = (ms) => new Date(agora - ms).toISOString();

export const GENEROS = [
  'Rock',
  'MPB',
  'Samba',
  'Pop',
  'Rap',
  'Eletrônica',
  'Forró',
  'Jazz',
  'Sertanejo',
  'Metal',
  'Indie',
  'Reggae',
];

/** Conta de demonstração para entrar sem o back-end ligado. */
export const CONTA_DEMO = { email: 'marina@email.com', senha: 'senha1234' };

export const USUARIOS = [
  { id: 1, nome: 'Marina Souza', username: 'marinasouza', email: 'marina@email.com', cor: '#14532d', bio: 'Ouço MPB no café da manhã e rock no resto do dia.', generos: ['MPB', 'Rock', 'Forró'] },
  { id: 2, nome: 'Rafael Lima', username: 'rafaellima', cor: '#0f766e', segueVoce: true },
  { id: 3, nome: 'João Pedro', username: 'joaopedro', cor: '#14532d', segueVoce: true },
  { id: 4, nome: 'Larissa Prado', username: 'larissaprado', cor: '#14532d', segueVoce: true },
  { id: 5, nome: 'Beatriz Nunes', username: 'beatriznunes', cor: '#14532d', segueVoce: true },
  { id: 6, nome: 'Camila Rocha', username: 'camilarocha', cor: '#14532d' },
  { id: 7, nome: 'Antônio Carlos', username: 'antoniocarlos', cor: '#14532d' },
  { id: 8, nome: 'Thiago Mendes', username: 'thiagomendes', cor: '#14532d' },
  { id: 9, nome: 'Lucas Ferreira', username: 'lucasferreira', cor: '#14532d' },
  { id: 10, nome: 'Pedro Henrique', username: 'pedrohenrique', cor: '#14532d' },
  { id: 11, nome: 'Ana Clara', username: 'anaclara', cor: '#9333ea' },
];

/** Quem a conta de demonstração já segue (os três primeiros seguem de volta: são amigos). */
export const SEGUINDO_DEMO = [2, 3, 4];

export const ARTISTAS = [
  { id: 101, nome: 'Milton Nascimento', genero: 'MPB', cor: '#2e4a3b', seguidores: 15800 },
  { id: 102, nome: 'Chico Science & Nação Zumbi', genero: 'Rock', cor: '#8b3a12', seguidores: 6200 },
  { id: 103, nome: 'Chico Buarque', genero: 'MPB', cor: '#1c1c1c', seguidores: 21000 },
  { id: 104, nome: 'Novos Baianos', genero: 'MPB', cor: '#9a7a12', seguidores: 8400 },
  { id: 105, nome: 'Pitty', genero: 'Rock', cor: '#3b1f4a', seguidores: 12000 },
  { id: 106, nome: 'Cartola', genero: 'Samba', cor: '#4f5e2e', seguidores: 7300 },
  { id: 107, nome: 'Legião Urbana', genero: 'Rock', cor: '#1f3a32', seguidores: 19000 },
  { id: 108, nome: 'Radiohead', genero: 'Rock', cor: '#2b4a6e', seguidores: 25000 },
  { id: 109, nome: 'Gilberto Gil', genero: 'MPB', cor: '#a65420', seguidores: 18000 },
  { id: 110, nome: 'Fleetwood Mac', genero: 'Rock', cor: '#5e4a38', seguidores: 9100 },
  { id: 111, nome: 'Elba Ramalho', genero: 'Forró', cor: '#9a7a12', seguidores: 5400 },
  { id: 112, nome: 'Caetano Veloso', genero: 'MPB', cor: '#2b4a6e', seguidores: 20000 },
  { id: 113, nome: 'Luiz Gonzaga', genero: 'Forró', cor: '#7a1f2b', seguidores: 11000 },
  { id: 114, nome: 'Gal Costa', genero: 'MPB', cor: '#4b4a82', seguidores: 13000 },
  { id: 115, nome: 'Djavan', genero: 'MPB', cor: '#8a4f33', seguidores: 14000 },
];

/** Artistas sugeridos no onboarding (A4), na ordem do Figma. */
export const ARTISTAS_SUGERIDOS = [109, 105, 111, 112, 107, 113, 114, 115];

export const OBRAS = [
  { id: 201, titulo: 'Clube da Esquina', tipo: 'ALBUM', artistaId: 101, artistaNome: 'Milton Nascimento e Lô Borges', genero: 'MPB', ano: 1972, cor: '#2e4a3b', faixa: 'Tudo Que Você Podia Ser' },
  { id: 202, titulo: 'Da Lama ao Caos', tipo: 'ALBUM', artistaId: 102, artistaNome: 'Chico Science & Nação Zumbi', genero: 'Rock', ano: 1994, cor: '#8b3a12', faixa: 'A Praieira' },
  { id: 203, titulo: 'Construção', tipo: 'MUSICA', artistaId: 103, artistaNome: 'Chico Buarque', genero: 'MPB', ano: 1971, cor: '#1c1c1c' },
  { id: 204, titulo: 'Acabou Chorare', tipo: 'ALBUM', artistaId: 104, artistaNome: 'Novos Baianos', genero: 'MPB', ano: 1972, cor: '#9a7a12', faixa: 'Preta Pretinha' },
  { id: 205, titulo: 'Pitty', tipo: 'ARTISTA', artistaId: 105, artistaNome: 'Artista · Rock', genero: 'Rock', cor: '#3b1f4a', faixa: 'Admirável Chip Novo' },
  { id: 206, titulo: 'Cartola (1976)', tipo: 'ALBUM', artistaId: 106, artistaNome: 'Cartola', genero: 'Samba', ano: 1976, cor: '#4f5e2e', faixa: 'As Rosas Não Falam' },
  { id: 207, titulo: 'Tempo Perdido', tipo: 'MUSICA', artistaId: 107, artistaNome: 'Legião Urbana', genero: 'Rock', ano: 1986, cor: '#1f3a32' },
  { id: 208, titulo: 'OK Computer', tipo: 'ALBUM', artistaId: 108, artistaNome: 'Radiohead', genero: 'Rock', ano: 1997, cor: '#2b4a6e', faixa: 'Paranoid Android' },
  { id: 209, titulo: 'Refazenda', tipo: 'ALBUM', artistaId: 109, artistaNome: 'Gilberto Gil', genero: 'MPB', ano: 1975, cor: '#a65420', faixa: 'Refazenda' },
  { id: 210, titulo: 'Rumours', tipo: 'ALBUM', artistaId: 110, artistaNome: 'Fleetwood Mac', genero: 'Rock', ano: 1977, cor: '#5e4a38', faixa: 'Dreams' },
];

function av(id, obraId, autorId, nota, texto, util, concordo, idadeMs, extras = {}) {
  const obra = OBRAS.find((o) => o.id === obraId);
  const autor = USUARIOS.find((u) => u.id === autorId);
  return {
    id,
    obraId,
    obraTitulo: obra.titulo,
    obraTipo: obra.tipo,
    obraGenero: obra.genero,
    obraCapaUrl: null,
    obraCor: obra.cor,
    obraAno: obra.ano,
    obraFaixa: obra.faixa || obra.titulo,
    obraTrechoAudioUrl: null,
    artistaId: obra.artistaId,
    artistaNome: obra.artistaNome,
    autorId,
    autorNome: autor.nome,
    nota,
    texto,
    util,
    naoUtil: Math.round(util / 30),
    concordo,
    discordo: Math.round(concordo / 24),
    criadoEm: atras(idadeMs),
    exemplo: true,
    ...extras,
  };
}

export const AVALIACOES = [
  av(1, 201, 1, 5, 'Ouvi inteiro numa viagem de ônibus para Diamantina e entendi por que tanta gente fala desse disco. Tudo Que Você Podia Ser abre de um jeito que não deixa você pular faixa. As cordas entram sem pedir licença, e Cais fecha o lado A como se fosse um filme.', 128, 96, 3 * DIA),
  av(2, 202, 2, 5, 'Guitarra pesada com alfaia ainda soa novo. A Praieira é só a porta de entrada.', 87, 71, 2 * DIA),
  av(3, 203, 5, 5, 'Cada verso termina numa proparoxítona e nada soa forçado.', 142, 130, 4 * DIA),
  av(4, 204, 3, 4, 'Preta Pretinha é longa e eu não queria que acabasse. Tirei uma estrela pelo meio do disco.', 54, 38, 1 * DIA),
  av(5, 205, 6, 4, 'Vi o show de 20 anos e a banda continua afiada.', 41, 33, 5 * DIA),
  av(6, 206, 7, 5, 'As Rosas Não Falam em vinil, domingo de manhã.', 76, 69, 6 * DIA),
  av(7, 207, 4, 4, 'Toca em toda festa de família e eu nunca enjoei.', 58, 51, 0.5 * DIA),
  av(8, 208, 8, 5, 'Paranoid Android tem três músicas dentro de uma.', 98, 84, 3.5 * DIA),
  av(9, 209, 9, 4, 'Mais calmo que o Gil dos anos 60. Funciona melhor ouvido de uma vez, sem modo aleatório.', 29, 24, 2.5 * DIA),
  av(10, 210, 10, 5, 'Gravado por uma banda brigando e mesmo assim soa coeso.', 47, 40, 7 * DIA),
  // Outras avaliações do Clube da Esquina (aparecem em "Mais avaliações" no card aberto)
  av(11, 201, 2, 5, 'Primeira vez ouvindo com fone bom. O baixo de Cais é outra coisa.', 40, 31, 8 * DIA),
  av(12, 201, 11, 4, 'Lindo, mas longo demais para ouvir de uma vez.', 22, 9, 9 * DIA),
  av(13, 201, 10, 5, 'O disco que me fez gostar de MPB.', 18, 12, 10 * DIA),
  av(14, 201, 4, 5, 'Trem Azul no repeat a semana toda.', 15, 10, 11 * DIA),
];

let proximoComentario = 1000;
function com(autorId, texto, curtidas, idadeMs, respostas = []) {
  return {
    id: proximoComentario++,
    autorId,
    texto,
    curtidas,
    criadoEm: atras(idadeMs),
    editado: false,
    respostas,
  };
}

const HORA = 60 * 60 * 1000;

/** Comentários iniciais, por id de avaliação. */
export const COMENTARIOS = {
  1: [
    com(2, 'Concordo demais. Cais é a melhor faixa do disco, e quase ninguém fala dela.', 12, 2 * HORA, [
      com(1, '@rafaellima Cais é absurda mesmo!', 3, 1 * HORA),
      com(3, 'Vou ouvir hoje com isso na cabeça.', 1, 0.8 * HORA),
      com(4, 'O lado B também merece.', 0, 0.5 * HORA),
    ]),
    com(11, 'Discordo um pouco: acho o disco longo demais para ouvir de uma vez. Mas a primeira metade é perfeita.', 4, 5 * HORA),
    com(5, 'Diamantina com esse disco deve ter sido lindo.', 2, 20 * HORA),
  ],
  2: [com(3, 'Esse disco mudou meu jeito de ouvir guitarra.', 5, 6 * HORA)],
  4: [com(1, 'Concordo com a estrela a menos, o meio cansa.', 2, 3 * HORA)],
};

export function buscarUsuarioExemplo(id) {
  return USUARIOS.find((u) => Number(u.id) === Number(id)) || null;
}

export function buscarArtistaExemplo(id) {
  return ARTISTAS.find((a) => Number(a.id) === Number(id)) || null;
}
