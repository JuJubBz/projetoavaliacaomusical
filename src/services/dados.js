/**
 * Camada entre as telas e a API.
 *
 * Cada função tenta primeiro o back-end (services/api.js). Se o servidor não responder
 * (erro de conexão), usa os dados de exemplo (data/exemplo.js) e passa a usá-los direto
 * nas próximas chamadas. Erros de verdade da API (400, 404...) continuam sendo lançados.
 *
 * O que for criado, editado ou excluído no modo de exemplo fica salvo no navegador (localStorage).
 */
import { ORIGEM_API, api, definirToken, servidorResponde, temSessaoNaApi } from './api';
import { dataUrlParaBlob } from '../utils/foto';
import { nomePublico } from '../utils/formatar';
import { ARTISTAS, ARTISTAS_SUGERIDOS, AVALIACOES, CONTA_DEMO, OBRAS, USUARIOS } from '../data/exemplo';

const CHAVE_ALTERACOES = 'riffreview_exemplo_alteracoes';
const CHAVE_CONTAS = 'riffreview_contas_locais';
const TAMANHO_PAGINA_AVALIACOES = 20;

/* ---------- conexão com o servidor e modo de exemplo ----------
 *
 * Quando uma chamada não chega ao servidor (desligado, acordando no Render, internet caiu),
 * o app passa a usar os dados de exemplo. Enquanto isso, confere a cada 15 s se a API voltou;
 * quando volta, sai do modo de exemplo e avisa as telas (useConexao) para recarregarem.
 */

const INTERVALO_VERIFICACAO = 15000;

let modoExemplo = false;
// Sobe a cada vez que o servidor volta; as telas usam para saber que precisam recarregar
let conexao = { semServidor: false, versao: 0 };
const ouvintesConexao = new Set();
let verificador = null;
let verificando = null;

export function estaEmModoExemplo() {
  return modoExemplo;
}

/** Para o useConexao (useSyncExternalStore): avisa quando entra ou sai do modo de exemplo. */
export function ouvirConexao(ouvinte) {
  ouvintesConexao.add(ouvinte);
  return () => ouvintesConexao.delete(ouvinte);
}

export function estadoConexao() {
  return conexao;
}

function mudarConexao(semServidor) {
  if (modoExemplo === semServidor) return;
  modoExemplo = semServidor;
  conexao = { semServidor, versao: conexao.versao + (semServidor ? 0 : 1) };
  ouvintesConexao.forEach((ouvinte) => ouvinte());
}

function entrarEmModoExemplo() {
  mudarConexao(true);
  if (!verificador && typeof window !== 'undefined') {
    verificador = setInterval(verificarServidor, INTERVALO_VERIFICACAO);
  }
}

/** Pergunta se a API voltou. Usado pelo relógio de 15 s e pelo botão "Tentar agora". */
export function verificarServidor() {
  if (!modoExemplo) return Promise.resolve(true);
  // Evita duas verificações ao mesmo tempo
  if (!verificando) {
    verificando = servidorResponde()
      .then((voltou) => {
        if (voltou) {
          clearInterval(verificador);
          verificador = null;
          mudarConexao(false);
        }
        return voltou;
      })
      .finally(() => {
        verificando = null;
      });
  }
  return verificando;
}

// Voltou a internet ou a pessoa voltou para a aba: confere na hora, sem esperar os 15 s
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => verificarServidor());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') verificarServidor();
  });
}

/** Erro sem status HTTP = o fetch nem chegou ao servidor. */
export function ehErroDeConexao(erro) {
  return !erro || erro.status === undefined || erro.status === 503;
}

function erroSemConexao() {
  // Sem "status", como os outros erros de conexão
  return new Error('Sem conexão com o servidor. Tente de novo em instantes.');
}

/**
 * Leitura: tenta a API; se ela não responder, usa os dados de exemplo.
 * No modo de exemplo vai direto para a reserva (a volta é cuidada pelo verificarServidor).
 */
async function comReserva(chamadaApi, reserva) {
  if (modoExemplo) return reserva();
  try {
    return await chamadaApi();
  } catch (erro) {
    if (!ehErroDeConexao(erro)) throw erro;
    entrarEmModoExemplo();
    return reserva();
  }
}

/**
 * Login e cadastro: sempre tentam a API primeiro, mesmo no modo de exemplo
 * (o servidor pode ter acabado de voltar). Sem conexão, usam as contas de exemplo.
 */
async function tentandoApi(chamadaApi, reserva) {
  try {
    const resultado = await chamadaApi();
    mudarConexao(false);
    return resultado;
  } catch (erro) {
    if (!ehErroDeConexao(erro)) throw erro;
    entrarEmModoExemplo();
    return reserva();
  }
}

/**
 * Gravação (criar, editar, excluir, salvar perfil). Quem entrou com uma conta do banco nunca
 * grava só no navegador: sem conexão, dá erro e nada se perde em silêncio.
 * Contas de exemplo e contas locais continuam gravando no navegador.
 */
async function gravando(chamadaApi, reserva) {
  if (!temSessaoNaApi()) return comReserva(chamadaApi, reserva);
  try {
    const resultado = await chamadaApi();
    mudarConexao(false);
    return resultado;
  } catch (erro) {
    if (!ehErroDeConexao(erro)) throw erro;
    entrarEmModoExemplo();
    throw erroSemConexao();
  }
}

/* ---------- alterações feitas no modo de exemplo ---------- */

function lerAlteracoes() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_ALTERACOES));
    return { novas: [], editadas: {}, excluidas: [], ...salvo };
  } catch {
    return { novas: [], editadas: {}, excluidas: [] };
  }
}

function salvarAlteracoes(alteracoes) {
  try {
    localStorage.setItem(CHAVE_ALTERACOES, JSON.stringify(alteracoes));
  } catch {
    // Sem espaço no navegador: a alteração vale só até recarregar a página
  }
}

function avaliacoesDeExemplo() {
  const { novas, editadas, excluidas } = lerAlteracoes();
  // Nome público escolhido em Configurações também vale nas avaliações já publicadas
  const nomes = {};
  Object.entries(lerPerfisLocais()).forEach(([chave, perfil]) => {
    if (perfil.nomeExibicao) nomes[chave.split(':')[1]] = perfil.nomeExibicao;
  });
  return [...novas, ...AVALIACOES]
    .filter((a) => !excluidas.includes(a.id))
    .map((a) => ({ ...a, ...(editadas[a.id] || {}), ...(nomes[a.autorId] ? { autorNome: nomes[a.autorId] } : {}) }));
}

/* ---------- imagens (upload) ---------- */

const PREFIXO_IMAGEM = '/api/imagens/';

/** Caminho salvo no banco ("/api/imagens/abc") → link completo para o <img>. Outros links passam direto. */
export function resolverImagem(url) {
  if (!url) return null;
  return url.startsWith(PREFIXO_IMAGEM) ? `${ORIGEM_API}${url}` : url;
}

/** Caminho inverso: link completo de uma imagem nossa → caminho para guardar no banco. */
function caminhoDaImagem(url) {
  if (!url) return '';
  const nosso = `${ORIGEM_API}${PREFIXO_IMAGEM}`;
  return url.startsWith(nosso) ? url.slice(ORIGEM_API.length) : url;
}

/**
 * Garante que a imagem está guardada no servidor e devolve o caminho para salvar.
 * Imagem nova (data URL, vinda do <input type="file">) é enviada; link que já existe só é convertido.
 */
async function guardarImagem(url) {
  if (!url) return '';
  if (!url.startsWith('data:')) return caminhoDaImagem(url);
  const enviada = await api.enviarImagem(dataUrlParaBlob(url), 'imagem.jpg');
  return enviada.url;
}

/** Deixa as avaliações da API no mesmo formato das de exemplo. */
export function normalizarAvaliacao(a) {
  if (!a) return a;
  const imagem = resolverImagem(a.imagemUrl);
  return {
    ...a,
    // O card mostra a imagem enviada pela pessoa; sem ela, a capa da obra
    imagemUrl: imagem,
    autorFoto: a.autorFoto ?? resolverImagem(a.autorFotoUrl),
    autorUsername: a.autorUsername ?? null,
    capaDaObra: a.capaDaObra ?? a.obraCapaUrl,
    obraCapaUrl: imagem || a.obraCapaUrl,
    util: a.util ?? a.curtidas ?? 0,
    naoUtil: a.naoUtil ?? 0,
    concordo: a.concordo ?? 0,
    discordo: a.discordo ?? 0,
    criadoEm: a.criadoEm ?? a.dataCriacao ?? a.createdAt ?? a.dataPublicacao ?? null,
    obraFaixa: a.obraFaixa ?? a.obraTitulo,
    comentarios: a.comentarios ?? 0,
  };
}

const normalizarLista = (lista) => (Array.isArray(lista) ? lista.map(normalizarAvaliacao) : []);

async function carregarTodasAsPaginas(buscarPagina) {
  const itens = [];
  let pagina = 0;
  let temProxima = true;
  while (temProxima) {
    const resultado = await buscarPagina(pagina, TAMANHO_PAGINA_AVALIACOES);
    itens.push(...(resultado.itens || []));
    temProxima = Boolean(resultado.temProxima);
    pagina += 1;
  }
  return itens;
}

/**
 * Relevância de uma avaliação para o termo buscado (mesma regra do back-end):
 * 3 = título ou artista igual ao termo · 2 = começa com o termo · 1 = contém o termo ·
 * 0 = só o texto da avaliação cita o termo.
 */
function relevancia(a, termo) {
  if (!termo) return 0;
  const campos = [a.obraTitulo, a.artistaNome].map((c) => (c || '').toLowerCase());
  if (campos.some((c) => c === termo)) return 3;
  if (campos.some((c) => c.startsWith(termo))) return 2;
  if (campos.some((c) => c.includes(termo))) return 1;
  return 0;
}

function filtrarAvaliacoesDeExemplo(filtros = {}) {
  const termo = (filtros.q || '').trim().toLowerCase();
  const genero = (filtros.genero || '').trim().toLowerCase();
  const lista = avaliacoesDeExemplo()
    .filter((a) => !filtros.tipo || a.obraTipo === filtros.tipo)
    .filter((a) => !genero || [a.obraGenero, a.artistaGenero].some((g) => (g || '').toLowerCase() === genero))
    .filter((a) => !filtros.notaMin || Number(a.nota) >= Number(filtros.notaMin))
    .filter((a) => !termo || relevancia(a, termo) > 0 || (a.texto || '').toLowerCase().includes(termo));
  const data = (a) => new Date(a.criadoEm || 0).getTime() || 0;
  // "Mais votadas": likes menos dislikes; empate, mais likes primeiro (igual ao back-end)
  const maisVotadas = filtros.ordem === 'mais_votadas';
  const saldo = (a) => (maisVotadas ? (a.util || 0) - (a.naoUtil || 0) : 0);
  const likes = (a) => (maisVotadas ? a.util || 0 : 0);
  lista.sort(
    (a, b) =>
      relevancia(b, termo) - relevancia(a, termo) || saldo(b) - saldo(a) || likes(b) - likes(a) || data(b) - data(a),
  );
  return lista;
}

/* ---------- avaliações ---------- */

export function listarAvaliacoes() {
  return comReserva(
    async () => normalizarLista(await carregarTodasAsPaginas((pagina, tamanho) =>
      api.listarAvaliacoesPagina({ ordem: 'recentes' }, pagina, tamanho))),
    async () => avaliacoesDeExemplo(),
  );
}

export function listarAvaliacoesPagina(filtros = {}, pagina = 0) {
  return comReserva(
    async () => {
      const resultado = await api.listarAvaliacoesPagina(filtros, pagina, TAMANHO_PAGINA_AVALIACOES);
      return { ...resultado, itens: normalizarLista(resultado.itens) };
    },
    async () => {
      const lista = filtrarAvaliacoesDeExemplo(filtros);
      const inicio = pagina * TAMANHO_PAGINA_AVALIACOES;
      return {
        itens: lista.slice(inicio, inicio + TAMANHO_PAGINA_AVALIACOES),
        temProxima: inicio + TAMANHO_PAGINA_AVALIACOES < lista.length,
        total: lista.length,
      };
    },
  );
}

export function buscarAvaliacao(id) {
  return comReserva(
    async () => normalizarAvaliacao(await api.buscarAvaliacaoPorId(id)),
    async () => {
      const encontrada = avaliacoesDeExemplo().find((a) => Number(a.id) === Number(id));
      if (!encontrada) {
        const erro = new Error('Esta avaliação não está mais disponível.');
        erro.status = 404;
        throw erro;
      }
      return encontrada;
    },
  );
}

export function listarAvaliacoesDaObra(obraId) {
  return comReserva(
    async () => normalizarLista(await carregarTodasAsPaginas(async (pagina, tamanho) => {
      return api.listarAvaliacoesPorObraPagina(obraId, pagina, tamanho);
    })),
    async () => avaliacoesDeExemplo().filter((a) => Number(a.obraId) === Number(obraId)),
  );
}

export function criarAvaliacao({ obra, nota, texto, imagemUrl }, usuario) {
  return gravando(
    async () => {
      let obraId = obra.id;
      // Obra vinda da busca do Deezer ainda não existe no banco: importa antes
      if (!obraId && obra.deezerId) {
        const importada = await api.importarObraDeezer(obra);
        obraId = importada.id;
      }
      const imagem = await guardarImagem(imagemUrl);
      const criada = await api.criarAvaliacao({ obraId, nota, texto, imagemUrl: imagem || null });
      return normalizarAvaliacao(criada);
    },
    async () => {
      const alteracoes = lerAlteracoes();
      const nova = {
        id: Date.now(),
        obraId: obra.id ?? `deezer-${obra.deezerId}`,
        obraTitulo: obra.titulo,
        obraTipo: obra.tipo,
        obraGenero: obra.genero || '',
        obraCapaUrl: imagemUrl || obra.capaUrl || null,
        obraCor: obra.cor || '#2e4a3b',
        obraAno: obra.ano,
        obraFaixa: obra.faixa || obra.titulo,
        obraTrechoAudioUrl: obra.trechoAudioUrl || null,
        artistaId: obra.artistaId,
        artistaNome: obra.artistaNome,
        autorId: usuario.id,
        autorNome: nomePublico(usuario),
        nota,
        texto,
        util: 0,
        naoUtil: 0,
        concordo: 0,
        discordo: 0,
        criadoEm: new Date().toISOString(),
        exemplo: true,
      };
      alteracoes.novas.unshift(nova);
      salvarAlteracoes(alteracoes);
      return nova;
    },
  );
}

/**
 * O usuário fica no parâmetro por compatibilidade; na API, quem identifica o autor é o token.
 * imagemUrl: undefined mantém a imagem, null volta para a capa da obra, data URL troca por uma nova.
 */
export function atualizarAvaliacao(avaliacao, { nota, texto, imagemUrl }, _usuario) {
  return gravando(
    async () => {
      // null no corpo = não mexer; "" = tirar a imagem
      const imagem = imagemUrl === undefined ? null : await guardarImagem(imagemUrl);
      return normalizarAvaliacao(await api.atualizarAvaliacao({ id: avaliacao.id, nota, texto, imagemUrl: imagem }));
    },
    async () => {
      const alteracoes = lerAlteracoes();
      const mudancas = { nota, texto, editadaEm: new Date().toISOString() };
      if (imagemUrl) mudancas.obraCapaUrl = imagemUrl;
      else if (imagemUrl === null && avaliacao.capaDaObra !== undefined) mudancas.obraCapaUrl = avaliacao.capaDaObra;
      const nova = alteracoes.novas.find((a) => a.id === avaliacao.id);
      if (nova) Object.assign(nova, mudancas);
      else alteracoes.editadas[avaliacao.id] = { ...(alteracoes.editadas[avaliacao.id] || {}), ...mudancas };
      salvarAlteracoes(alteracoes);
      return { ...avaliacao, ...mudancas };
    },
  );
}

export function excluirAvaliacao(avaliacao, _usuario) {
  return gravando(
    () => api.excluirAvaliacao(avaliacao.id),
    async () => {
      const alteracoes = lerAlteracoes();
      alteracoes.novas = alteracoes.novas.filter((a) => a.id !== avaliacao.id);
      alteracoes.excluidas.push(avaliacao.id);
      salvarAlteracoes(alteracoes);
      return null;
    },
  );
}

/* ---------- obras (passo 1 de Criar avaliação) ---------- */

export function buscarObras(termo) {
  const t = termo.trim().toLowerCase();
  return comReserva(
    async () => {
      const lista = await api.buscarDeezer(termo);
      return (lista || []).map((item) => ({ ...item, ano: item.ano ?? item.anoLancamento }));
    },
    async () =>
      OBRAS.filter(
        (o) => o.titulo.toLowerCase().includes(t) || o.artistaNome.toLowerCase().includes(t),
      ).slice(0, 8),
  );
}

export function buscarObra(id) {
  return comReserva(
    () => api.buscarObraPorId(id),
    async () => OBRAS.find((o) => Number(o.id) === Number(id)) || null,
  );
}

/* ---------- contas ---------- */

async function hashSenha(senha) {
  const bytes = new TextEncoder().encode(senha);
  const resumo = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(resumo), (b) => b.toString(16).padStart(2, '0')).join('');
}

function lerContasLocais() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_CONTAS)) || [];
  } catch {
    return [];
  }
}

function erroCredenciais() {
  const erro = new Error('E-mail ou senha incorretos.');
  erro.status = 401;
  return erro;
}

/* ---------- usuário: formato da API <-> formato das telas ---------- */

/** "Rock,MPB" → ['Rock', 'MPB']. Listas (dados de exemplo) passam direto. */
export function lerGeneros(valor) {
  if (Array.isArray(valor)) return valor;
  return (valor || '').split(',').map((g) => g.trim()).filter(Boolean);
}

/**
 * A API guarda nomeUsuario, fotoUrl e generos (texto). As telas usam username, foto e generos (lista).
 * Só preenche o campo quando a API mandou, para não apagar o que já estava na sessão.
 */
export function normalizarUsuario(u) {
  if (!u || u.origem) return u;
  const saida = { ...u };
  if (u.nomeUsuario !== undefined) saida.username = u.nomeUsuario || null;
  if (u.fotoUrl !== undefined) saida.foto = resolverImagem(u.fotoUrl);
  if (u.generos !== undefined) saida.generos = lerGeneros(u.generos);
  return saida;
}

/** Caminho inverso, para o PUT /api/usuarios. Foto null vira "" (o back-end entende como remover). */
function camposParaApi({ username, foto, generos, ...resto }) {
  const saida = { ...resto };
  if (username !== undefined) saida.nomeUsuario = username;
  if (foto !== undefined) saida.fotoUrl = foto || '';
  if (generos !== undefined) saida.generos = lerGeneros(generos).join(',');
  return saida;
}

/** Faz login na API, guarda o token JWT e devolve os dados do usuário. */
async function entrarNaApi(email, senha) {
  const resposta = await api.login({ email, senha });
  definirToken(resposta.token);
  return normalizarUsuario(resposta.usuario);
}

export function entrar(email, senha) {
  return tentandoApi(
    () => entrarNaApi(email, senha),
    async () => {
      definirToken(null);
      const emailNormal = email.trim().toLowerCase();
      if (emailNormal === CONTA_DEMO.email && senha === CONTA_DEMO.senha) {
        const demo = USUARIOS[0];
        return { id: demo.id, nome: demo.nome, email: demo.email, bio: demo.bio, origem: 'exemplo' };
      }
      const conta = lerContasLocais().find((c) => c.email === emailNormal);
      // Conta que não existe neste navegador: provavelmente é do banco, e o servidor não respondeu
      if (!conta) throw erroSemConexao();
      if (conta.senhaHash !== (await hashSenha(senha))) throw erroCredenciais();
      return { id: conta.id, nome: conta.nome, email: conta.email, origem: 'local' };
    },
  );
}

/**
 * Cadastro: primeiro o código chega no e-mail (enviarCodigoCadastro), depois a conta é criada
 * com o código (cadastrar com codigoVerificacao). Sem servidor não há como mandar e-mail:
 * devolve { semServidor: true } e o cadastro segue como conta local, só neste navegador.
 */
export function enviarCodigoCadastro(email) {
  return tentandoApi(
    () => api.enviarCodigoCadastro(email.trim()),
    () => ({ semServidor: true }),
  );
}

export function cadastrar({ nome, email, senha, aceitarTermos, codigoVerificacao }) {
  // Com código, a conta é do banco: se a conexão cair agora, avisa em vez de criar uma conta local
  if (codigoVerificacao) {
    return apenasNaApi(async () => {
      await api.cadastrarUsuario({ nome, email, senha, aceitarTermos, codigoVerificacao });
      return entrarNaApi(email, senha);
    });
  }
  return tentandoApi(
    // Depois do cadastro já faz o login, para o onboarding poder salvar o perfil com o token
    async () => {
      await api.cadastrarUsuario({ nome, email, senha, aceitarTermos });
      return entrarNaApi(email, senha);
    },
    async () => {
      definirToken(null);
      const emailNormal = email.trim().toLowerCase();
      const contas = lerContasLocais();
      if (emailNormal === CONTA_DEMO.email || contas.some((c) => c.email === emailNormal)) {
        const erro = new Error('Este e-mail já tem conta.');
        erro.status = 409;
        throw erro;
      }
      const conta = { id: Date.now(), nome, email: emailNormal, senhaHash: await hashSenha(senha) };
      contas.push(conta);
      localStorage.setItem(CHAVE_CONTAS, JSON.stringify(contas));
      return { id: conta.id, nome, email: emailNormal, origem: 'local' };
    },
  );
}

/* ---------- recuperação de senha ---------- */

/** Rotas que só fazem sentido com o servidor: sem conexão, a mensagem diz isso claramente. */
async function apenasNaApi(chamadaApi) {
  try {
    const resultado = await chamadaApi();
    mudarConexao(false);
    return resultado;
  } catch (erro) {
    if (ehErroDeConexao(erro)) {
      throw new Error('Não conseguimos falar com o servidor. Verifique a conexão e tente de novo.');
    }
    throw erro;
  }
}

/** Contas locais (criadas sem servidor) não têm e-mail confirmado, então só as do banco recuperam a senha. */
export function solicitarCodigoSenha(email) {
  return apenasNaApi(() => api.solicitarCodigoSenha(email.trim()));
}

export function verificarCodigoSenha(email, codigo) {
  return apenasNaApi(() => api.verificarCodigoSenha(email.trim(), codigo));
}

export function redefinirSenha(email, tokenRedefinicao, novaSenha) {
  return apenasNaApi(() => api.redefinirSenha(email.trim(), tokenRedefinicao, novaSenha));
}

/* ---------- gerenciar conta (RF07) ---------- */

function erroConta(mensagem, status = 400) {
  const erro = new Error(mensagem);
  erro.status = status;
  return erro;
}

/**
 * Sem servidor: confere a senha da conta criada neste navegador e chama fn(conta, contas).
 * A conta de demonstração não pode ser alterada.
 */
async function mexerNaContaLocal(usuario, senha, fn) {
  if (usuario.origem === 'exemplo') throw erroConta('A conta de demonstração não pode ser alterada.');
  const contas = lerContasLocais();
  const conta = contas.find((c) => Number(c.id) === Number(usuario.id));
  if (!conta) throw erroConta('Conta não encontrada.', 404);
  if (conta.senhaHash !== (await hashSenha(senha))) throw erroConta('Senha atual incorreta.');
  const resultado = await fn(conta, contas);
  localStorage.setItem(CHAVE_CONTAS, JSON.stringify(contas));
  return resultado;
}

/** Mesma regra do back-end (RNF08). Devolve a mensagem de erro ou ''. */
export function erroDaSenha(senha) {
  if (!senha || senha.length < 8) return 'A senha deve ter no mínimo 8 caracteres.';
  if (!/[a-zA-Z]/.test(senha) || !/\d/.test(senha)) return 'A senha deve ter pelo menos uma letra e um número.';
  return '';
}

/**
 * Troca de e-mail em dois passos: a senha confirma que é a pessoa e o código chega no novo endereço.
 * Só funciona com conta do servidor: sem servidor não há como mandar o código.
 */
export function solicitarTrocaEmail(usuario, novoEmail, senhaAtual) {
  if (!temSessaoNaApi()) return Promise.reject(erroConta('Para trocar o e-mail, entre com uma conta conectada ao servidor.'));
  return apenasNaApi(() => api.solicitarTrocaEmail(novoEmail.trim(), senhaAtual));
}

export function confirmarTrocaEmail(usuario, novoEmail, codigo) {
  if (!temSessaoNaApi()) return Promise.reject(erroConta('Para trocar o e-mail, entre com uma conta conectada ao servidor.'));
  return apenasNaApi(async () => normalizarUsuario(await api.confirmarTrocaEmail(novoEmail.trim(), codigo)));
}

/** Troca o nome do cadastro, sempre confirmando com a senha atual. */
export function alterarNome(usuario, novoNome, senhaAtual) {
  const nome = novoNome.trim().replace(/\s+/g, ' ');
  return gravando(
    async () => normalizarUsuario(await api.alterarNome(nome, senhaAtual)),
    () =>
      mexerNaContaLocal(usuario, senhaAtual, (conta) => {
        if (nome.length < 2) throw erroConta('O nome deve ter de 2 a 120 caracteres.');
        if (nome === conta.nome) throw erroConta('Esse já é o nome da sua conta.');
        conta.nome = nome;
        // Uma cópia antiga do nome no perfil salvo no navegador passaria por cima da conta
        const salvos = lerPerfisLocais();
        const chave = `local:${usuario.id}`;
        if (salvos[chave]?.nome !== undefined) {
          delete salvos[chave].nome;
          localStorage.setItem(CHAVE_PERFIS, JSON.stringify(salvos));
        }
        return { ...usuario, nome };
      }),
  );
}

export function alterarSenha(usuario, senhaAtual, novaSenha) {
  return gravando(
    () => api.alterarSenha(senhaAtual, novaSenha),
    () =>
      mexerNaContaLocal(usuario, senhaAtual, async (conta) => {
        const novoHash = await hashSenha(novaSenha);
        if (novoHash === conta.senhaHash) throw erroConta('A nova senha precisa ser diferente da atual.');
        conta.senhaHash = novoHash;
      }),
  );
}

/** Apaga a conta (no banco ou neste navegador). Depois disso a tela chama sair(). */
export function excluirConta(usuario, senha) {
  return gravando(
    () => api.excluirConta(senha),
    () =>
      mexerNaContaLocal(usuario, senha, (conta, contas) => {
        contas.splice(contas.indexOf(conta), 1);
        const perfis = lerPerfisLocais();
        delete perfis[`local:${usuario.id}`];
        localStorage.setItem(CHAVE_PERFIS, JSON.stringify(perfis));
        const alteracoes = lerAlteracoes();
        alteracoes.novas = alteracoes.novas.filter((a) => Number(a.autorId) !== Number(usuario.id));
        salvarAlteracoes(alteracoes);
      }),
  );
}

/* ---------- perfis (D1) e configurações (D6) ---------- */

const CHAVE_PERFIS = 'riffreview_perfis_locais';

function lerPerfisLocais() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_PERFIS)) || {};
  } catch {
    return {};
  }
}

/** Favoritos de exemplo da conta de demonstração (ids de data/exemplo.js). */
const FAVORITOS_DEMO = { artistasFavoritos: '109,101,105,111,106', albunsFavoritos: '209,201', musicasFavoritas: '203,207' };

/** Perfil quando o servidor está desligado: conta de demonstração ou contas criadas neste navegador. */
function perfilLocal(id) {
  const salvos = lerPerfisLocais();
  const demo = USUARIOS.find((u) => Number(u.id) === Number(id));
  if (demo) return { ...demo, ...(Number(id) === 1 ? FAVORITOS_DEMO : {}), origem: 'exemplo', ...salvos[`exemplo:${id}`] };
  const conta = lerContasLocais().find((c) => Number(c.id) === Number(id));
  if (!conta) return null;
  const { senhaHash: _senha, ...publico } = conta;
  return { ...publico, origem: 'local', ...salvos[`local:${id}`] };
}

export function buscarPerfil(id) {
  return comReserva(
    async () => normalizarUsuario(await api.buscarUsuarioPorId(id)),
    async () => {
      const perfil = perfilLocal(id);
      if (!perfil) {
        const erro = new Error('Perfil não encontrado.');
        erro.status = 404;
        throw erro;
      }
      return perfil;
    },
  );
}

/**
 * Dados do servidor para atualizar a sessão (foto, @ e gêneros podem ter mudado em outro aparelho).
 * Sem reserva: se o servidor não responder, a sessão fica como está.
 */
export async function buscarMeuPerfilNoServidor() {
  return normalizarUsuario(await api.buscarMeuPerfil());
}

/** O @ está livre no banco? true/false; null quando não deu para perguntar (sem servidor). */
export async function nomeUsuarioDisponivelNoServidor(valor) {
  if (modoExemplo) return null;
  try {
    return (await api.nomeUsuarioDisponivel(valor)).disponivel;
  } catch {
    return null;
  }
}

/** Dados completos do próprio usuário (com e-mail e nome do cadastro), para Configurações. */
export function buscarMeuPerfil(usuario) {
  return comReserva(
    async () => normalizarUsuario(await api.buscarMeuPerfil()),
    async () => perfilLocal(usuario.id) || usuario,
  );
}

export function listarAvaliacoesDoAutor(autorId) {
  return comReserva(
    async () => normalizarLista(await carregarTodasAsPaginas(async (pagina, tamanho) => {
      return api.listarAvaliacoesPorAutorPagina(autorId, pagina, tamanho);
    })),
    async () => avaliacoesDeExemplo().filter((a) => Number(a.autorId) === Number(autorId)),
  );
}

/**
 * Salva os dados do perfil. Campos: nome (do cadastro), nomeExibicao (público), bio,
 * username, foto, generos (lista) e os favoritos, guardados como listas de ids ("12,15,7").
 */
export function atualizarPerfil(usuario, campos) {
  return gravando(
    async () => {
      // Parte dos dados completos (/me): o perfil público não traz o nome do cadastro
      const atual = await api.buscarMeuPerfil();
      // Foto nova vai primeiro para o armazenamento de imagens; no perfil fica só o caminho
      const comFoto = campos.foto === undefined ? campos : { ...campos, foto: await guardarImagem(campos.foto) };
      // Nome do cadastro e e-mail não vão por aqui: têm fluxo próprio com senha e código (o servidor ignora)
      const { nome: _nome, email: _email, ...resto } = { ...atual, ...camposParaApi(comFoto) };
      return normalizarUsuario(await api.atualizarUsuario({ ...resto, id: usuario.id }));
    },
    async () => {
      const salvos = lerPerfisLocais();
      const chave = `${usuario.origem || 'local'}:${usuario.id}`;
      const { nome: _nome, email: _email, ...permitidos } = campos;
      salvos[chave] = { ...salvos[chave], ...permitidos };
      localStorage.setItem(CHAVE_PERFIS, JSON.stringify(salvos));
      return perfilLocal(usuario.id) || { ...usuario, ...campos };
    },
  );
}

/**
 * Pessoas que já têm conta, para sugerir quem seguir.
 * Com o servidor ligado vem da tabela usuarios; sem ele, só as contas criadas neste
 * navegador e a conta de demonstração (os outros nomes de exemplo não são contas).
 */
export function listarUsuariosCadastrados() {
  return comReserva(
    async () => ((await api.listarUsuarios()) || []).map(normalizarUsuario),
    async () => [perfilLocal(USUARIOS[0].id), ...lerContasLocais().map((c) => perfilLocal(c.id))].filter(Boolean),
  );
}

/* ---------- seguir pessoas e artistas (RF24 e RF25) ---------- */

/**
 * Quem a pessoa segue, quem a segue e os artistas que ela segue, direto do banco.
 * Sem servidor devolve null: aí o SocialContext usa o que está salvo no navegador.
 */
export function buscarRede(usuarioId) {
  return comReserva(
    async () => {
      const rede = await api.buscarRede(usuarioId);
      return {
        seguindo: (rede?.seguindo || []).map(normalizarUsuario),
        seguidores: (rede?.seguidores || []).map(normalizarUsuario),
        artistas: rede?.artistas || [],
      };
    },
    async () => null,
  );
}

/** seguir: true segue, false deixa de seguir. */
export function seguirUsuario(id, seguir) {
  return seguir ? api.seguirUsuario(id) : api.deixarDeSeguirUsuario(id);
}

/** RF27 · Remove um seguidor da conta autenticada. */
export function removerSeguidor(seguidorId) {
  return api.removerSeguidor(seguidorId);
}

export function seguirArtista(id, seguir) {
  return seguir ? api.seguirArtista(id) : api.deixarDeSeguirArtista(id);
}

/** Artistas do passo 3 do onboarding: os mais avaliados do banco, ou os de exemplo sem servidor. */
export function listarArtistasParaSeguir(limite = 8) {
  return comReserva(
    async () =>
      ((await api.listarArtistas()) || [])
        .sort((a, b) => (b.totalAvaliacoes || 0) - (a.totalAvaliacoes || 0))
        .slice(0, limite),
    async () => ARTISTAS_SUGERIDOS.map((id) => ARTISTAS.find((a) => a.id === id)).filter(Boolean),
  );
}

/* ---------- votos e comentários (RF19 a RF23) ---------- */

// Na tela: grupo 'util' ou 'concordo'; valor 'util', 'naoUtil', 'concordo' ou 'discordo'
const GRUPO_API = { util: 'UTILIDADE', concordo: 'CONCORDANCIA' };
const VOTO_API = { util: 'UTIL', naoUtil: 'NAO_UTIL', concordo: 'CONCORDO', discordo: 'DISCORDO' };
const VOTO_TELA = Object.fromEntries(Object.entries(VOTO_API).map(([tela, apiValor]) => [apiValor, tela]));
const GRUPO_DO_VOTO = { UTIL: 'util', NAO_UTIL: 'util', CONCORDO: 'concordo', DISCORDO: 'concordo' };

/** Placar da API → { contagem: { util, naoUtil, concordo, discordo }, meu: { util, concordo } }. */
function lerPlacar(p) {
  return {
    contagem: { util: p.util, naoUtil: p.naoUtil, concordo: p.concordo, discordo: p.discordo },
    meu: { util: VOTO_TELA[p.meuVotoUtilidade] || null, concordo: VOTO_TELA[p.meuVotoConcordancia] || null },
  };
}

/** valor null desfaz o voto daquele grupo. */
export async function votar(avaliacaoId, grupo, valor) {
  const placar = valor ? await api.votar(avaliacaoId, VOTO_API[valor]) : await api.removerVoto(avaliacaoId, GRUPO_API[grupo]);
  return lerPlacar(placar);
}

/** { [avaliacaoId]: { util, concordo } } com os votos do usuário logado. Sem servidor: null. */
export function buscarMeusVotos() {
  return comReserva(
    async () => {
      const mapa = {};
      ((await api.meusVotos()) || []).forEach(({ avaliacaoId, tipo }) => {
        mapa[avaliacaoId] = { ...mapa[avaliacaoId], [GRUPO_DO_VOTO[tipo]]: VOTO_TELA[tipo] };
      });
      return mapa;
    },
    async () => null,
  );
}

/**
 * Comentário da API no formato das telas. "curtidas" fica sem a minha curtida
 * (a tela soma +1 quando "curtido" é verdadeiro), igual aos comentários de exemplo.
 */
export function normalizarComentario(c) {
  return {
    ...c,
    autorCor: '#14532d',
    autorFoto: resolverImagem(c.autorFoto),
    curtido: Boolean(c.curtidoPorMim),
    curtidas: (c.curtidas || 0) - (c.curtidoPorMim ? 1 : 0),
    daApi: true,
    respostas: (c.respostas || []).map(normalizarComentario),
  };
}

export async function listarComentarios(avaliacaoId) {
  return ((await api.listarComentarios(avaliacaoId)) || []).map(normalizarComentario);
}

export async function comentar(avaliacaoId, texto, respostaA = null) {
  return normalizarComentario(await api.comentar(avaliacaoId, texto, respostaA));
}

export async function editarComentario(id, texto) {
  return normalizarComentario(await api.editarComentario(id, texto));
}

export function excluirComentario(id) {
  return api.excluirComentario(id);
}

export function curtirComentario(id, curtir) {
  return curtir ? api.curtirComentario(id) : api.descurtirComentario(id);
}

/* ---------- favoritos: busca e montagem ---------- */

/** tipo: 'ARTISTA', 'ALBUM' ou 'MUSICA'. */
export function buscarParaFavoritos(termo, tipo) {
  const t = termo.trim().toLowerCase();
  return comReserva(
    async () =>
      ((await api.buscarDeezer(termo, tipo)) || []).map((item) => ({
        ...item,
        capaUrl: item.capaUrl || item.artistaFotoUrl || null,
        ano: item.anoLancamento,
        subtitulo: tipo === 'ARTISTA' ? item.genero || 'Artista' : undefined,
      })),
    async () => {
      if (tipo === 'ARTISTA') {
        return ARTISTAS.filter((a) => a.nome.toLowerCase().includes(t)).map(itemDeArtista);
      }
      return OBRAS.filter((o) => o.tipo === tipo && (o.titulo.toLowerCase().includes(t) || o.artistaNome.toLowerCase().includes(t)));
    },
  );
}

const itemDeArtista = (a) => ({ id: a.id, titulo: a.nome, capaUrl: a.fotoUrl || null, cor: a.cor, subtitulo: a.genero, tipo: 'ARTISTA' });

/** Garante que o item escolhido existe no banco (importa do Deezer se precisar) e devolve o id. */
export function guardarFavorito(item) {
  if (item.id) return Promise.resolve(item);
  return comReserva(
    async () => {
      if (item.tipo === 'ARTISTA') {
        const a = await api.importarArtistaDeezer(item);
        return itemDeArtista(a);
      }
      return api.importarObraDeezer(item);
    },
    async () => item,
  );
}

/** "12,15" → ids; texto antigo ("Gil, Milton") → nomes soltos, mostrados sem imagem. */
export function lerListaFavoritos(valor) {
  const partes = (valor || '').split(',').map((p) => p.trim()).filter(Boolean);
  const ids = partes.filter((p) => /^\d+$/.test(p)).map(Number);
  const nomes = partes.filter((p) => !/^\d+$/.test(p));
  return { ids, nomes };
}

/** Transforma a lista de ids salva no perfil nos itens com nome e capa, para mostrar. */
export async function carregarFavoritos(valor, tipo) {
  const { ids, nomes } = lerListaFavoritos(valor);
  const soltos = nomes.map((nome) => ({ id: null, titulo: nome, tipo }));
  const itens = await Promise.all(
    ids.map((id) =>
      comReserva(
        async () => {
          if (tipo === 'ARTISTA') return itemDeArtista((await api.buscarArtistaDetalhe(id)).artista);
          return api.buscarObraPorId(id);
        },
        async () => (tipo === 'ARTISTA' ? itemDeArtista(ARTISTAS.find((a) => a.id === id) || {}) : OBRAS.find((o) => o.id === id)),
      ).catch(() => null),
    ),
  );
  return [...itens.filter((i) => i && i.titulo), ...soltos];
}
