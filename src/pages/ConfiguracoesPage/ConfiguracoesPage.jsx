import { Camera, LogOut, Lock, Moon, Music, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Avatar } from '../../components/Avatar/Avatar';
import { BuscaFavoritos } from '../../components/BuscaFavoritos/BuscaFavoritos';
import { useAuth } from '../../context/AuthContext';
import { sugerirUsername, useSocial } from '../../context/SocialContext';
import { useTema } from '../../context/TemaContext';
import { useUi } from '../../context/UiContext';
import { GENEROS } from '../../data/exemplo';
import { useNomeUsuarioNoServidor } from '../../hooks/useNomeUsuarioNoServidor';
import { VerificacaoCodigo } from '../Auth/VerificacaoCodigo';
import * as dados from '../../services/dados';
import { reduzirFoto } from '../../utils/foto';
import { VERSAO_TERMOS } from '../TermosPage/TermosPage';
import { nomePublico } from '../../utils/formatar';
import styles from './ConfiguracoesPage.module.css';

const SECOES = [
  { id: 'perfil', rotulo: 'Perfil', Icone: User },
  { id: 'gosto', rotulo: 'Gosto musical', Icone: Music },
  { id: 'aparencia', rotulo: 'Aparência', Icone: Moon },
  { id: 'conta', rotulo: 'Conta', Icone: Lock },
];

const USERNAME_VALIDO = /^[a-z0-9_.]{3,20}$/;
const LIMITE_BIO = 160;
const TAMANHO_MAX_FOTO = 5 * 1024 * 1024; // LRH01

/** Junta os favoritos escolhidos no formato salvo no banco: "12,15,7". */
const paraTexto = (itens) => itens.map((i) => i.id ?? i.titulo).join(',');

/**
 * D6 · Configurações: Perfil, Gosto musical, Aparência e Conta.
 * No computador, menu à esquerda; no celular, as seções viram abas no topo.
 */
export function ConfiguracoesPage({ secao = 'perfil', navegar }) {
  const { usuario, atualizarSessao, sair } = useAuth();
  const ativa = SECOES.some((s) => s.id === secao) ? secao : 'perfil';

  if (!usuario) return null;

  return (
    <div className={styles.pagina}>
      <aside className={styles.menu}>
        <h1 className={styles.titulo}>Configurações</h1>
        <nav className={styles.secoes} aria-label="Seções das configurações">
          {SECOES.map(({ id, rotulo, Icone }) => (
            <button
              key={id}
              type="button"
              className={`${styles.secao} ${ativa === id ? styles.secaoAtiva : ''}`}
              aria-current={ativa === id ? 'page' : undefined}
              onClick={() => navegar('configuracoes', { secao: id })}
            >
              <Icone size={18} aria-hidden="true" />
              {rotulo}
            </button>
          ))}
          <button
            type="button"
            className={`${styles.secao} ${styles.sair}`}
            onClick={() => {
              sair();
              navegar('inicio');
            }}
          >
            <LogOut size={18} aria-hidden="true" />
            Sair
          </button>
        </nav>
      </aside>

      <section className={styles.painel}>
        {ativa === 'perfil' && <SecaoPerfil usuario={usuario} atualizarSessao={atualizarSessao} navegar={navegar} />}
        {ativa === 'gosto' && <SecaoGosto usuario={usuario} navegar={navegar} />}
        {ativa === 'aparencia' && <SecaoAparencia />}
        {ativa === 'conta' && <SecaoConta usuario={usuario} navegar={navegar} />}
      </section>
    </div>
  );
}

/* ---------- Perfil ---------- */

function SecaoPerfil({ usuario, atualizarSessao, navegar }) {
  const { perfil, salvarPerfil, usernameDisponivel } = useSocial();
  const { avisar } = useUi();
  const inputFoto = useRef(null);
  const [carregado, setCarregado] = useState(null);
  const [form, setForm] = useState(null);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    let ativo = true;
    dados
      .buscarMeuPerfil(usuario)
      .then((p) => ativo && setCarregado(p))
      .catch(() => ativo && setCarregado(usuario));
    return () => {
      ativo = false;
    };
  }, [usuario]);

  // Monta o formulário com o que veio do servidor; o que está no navegador só completa o que faltar
  useEffect(() => {
    if (!carregado) return;
    setForm({
      nomeExibicao: nomePublico(carregado),
      username: carregado.username || perfil?.username || sugerirUsername(carregado.nome),
      bio: carregado.bio || perfil?.bio || '',
      generos: carregado.generos?.length ? carregado.generos : perfil?.generos || [],
      foto: carregado.foto !== undefined ? carregado.foto : perfil?.foto || null,
    });
  }, [carregado, perfil]);

  // Confere o @ no banco enquanto a pessoa digita (o hook precisa vir antes do "return" abaixo)
  const usernameAtual = form?.username || '';
  const noServidor = useNomeUsuarioNoServidor(usernameAtual, USERNAME_VALIDO.test(usernameAtual));

  if (!form) return <p className={styles.carregando}>Carregando...</p>;

  const mudar = (campo, valor) => setForm({ ...form, [campo]: valor });
  const erroUsername = !USERNAME_VALIDO.test(form.username)
    ? 'Use de 3 a 20 letras minúsculas, números, ponto ou _.'
    : !usernameDisponivel(form.username) || noServidor === 'ocupado'
      ? 'Este nome de usuário já está em uso.'
      : '';
  const erroPublico = form.nomeExibicao.trim().length < 2 ? 'Digite como quer aparecer para os outros.' : '';

  const escolherFoto = (e) => {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (!arquivo) return;
    if (!arquivo.type.startsWith('image/') || arquivo.size > TAMANHO_MAX_FOTO) {
      avisar('Escolha uma imagem JPG ou PNG de até 5 MB.', { tipo: 'erro' });
      return;
    }
    reduzirFoto(arquivo)
      .then((foto) => mudar('foto', foto))
      .catch((err) => avisar(err.message, { tipo: 'erro' }));
  };

  const salvar = async (e) => {
    e.preventDefault();
    if (erroUsername || erroPublico) return;
    setSalvando(true);
    try {
      // Nome do cadastro e e-mail mudam só em Conta, com senha (e código, no caso do e-mail)
      const nome = (carregado.nome || '').trim();
      // Se o nome público for igual ao do cadastro, não precisa guardar duas vezes
      const nomeExibicao = form.nomeExibicao.trim() === nome ? '' : form.nomeExibicao.trim();
      const campos = { nomeExibicao, bio: form.bio.trim(), username: form.username, foto: form.foto, generos: form.generos };
      const salvo = await dados.atualizarPerfil(usuario, campos);
      // Cópia no navegador para o modo de exemplo (sem servidor)
      salvarPerfil({ foto: form.foto, username: form.username, generos: form.generos, bio: form.bio.trim() });
      atualizarSessao({
        ...usuario,
        nomeExibicao: salvo?.nomeExibicao ?? nomeExibicao,
        username: salvo?.username ?? form.username,
        foto: salvo?.foto !== undefined ? salvo.foto : form.foto,
        generos: salvo?.generos ?? form.generos,
      });
      setCarregado(salvo || carregado);
      avisar('Perfil salvo');
    } catch (err) {
      avisar(err.message || 'Não foi possível salvar. Tente de novo.', { tipo: 'erro' });
    } finally {
      setSalvando(false);
    }
  };

  return (
    <form className={styles.cartao} onSubmit={salvar} noValidate>
      <h2>Perfil</h2>

      <div className={styles.foto}>
        <Avatar nome={form.nomeExibicao} foto={form.foto} tamanho={88} comIniciais />
        <button type="button" className="btn btn-outline" onClick={() => inputFoto.current?.click()}>
          <Camera size={16} aria-hidden="true" /> Trocar foto
        </button>
        {form.foto && (
          <button type="button" className={styles.linkPerigo} onClick={() => mudar('foto', null)}>
            Remover
          </button>
        )}
        <input ref={inputFoto} type="file" accept="image/*" hidden onChange={escolherFoto} />
      </div>

      <div className={styles.duasColunas}>
        <Campo id="cfg-publico" rotulo="Nome público" ajuda="É o nome que aparece nos seus cards, comentários e no perfil." erro={erroPublico}>
          <input id="cfg-publico" value={form.nomeExibicao} maxLength={60} onChange={(e) => mudar('nomeExibicao', e.target.value)} />
        </Campo>
        <Campo
          id="cfg-username"
          rotulo="Nome de usuário"
          erro={erroUsername}
          ajuda={
            form.username === carregado.username
              ? ''
              : noServidor === 'verificando'
                ? 'Conferindo...'
                : noServidor === 'livre'
                  ? `@${form.username} está disponível`
                  : ''
          }
        >
          <div className={styles.comPrefixo}>
            <span>@</span>
            <input
              id="cfg-username"
              value={form.username}
              maxLength={20}
              onChange={(e) => mudar('username', e.target.value.toLowerCase().replace(/\s/g, ''))}
            />
          </div>
        </Campo>
      </div>

      <Campo id="cfg-bio" rotulo="Bio" ajuda={`${form.bio.length}/${LIMITE_BIO}`}>
        <textarea id="cfg-bio" value={form.bio} maxLength={LIMITE_BIO} onChange={(e) => mudar('bio', e.target.value)} />
      </Campo>

      <div className={styles.campo}>
        <span className={styles.rotulo} id="cfg-generos">
          Gêneros
        </span>
        <div className={styles.chips} role="group" aria-labelledby="cfg-generos">
          {GENEROS.map((g) => {
            const ativo = form.generos.includes(g);
            return (
              <button
                key={g}
                type="button"
                aria-pressed={ativo}
                className={`${styles.chip} ${ativo ? styles.chipAtivo : ''}`}
                onClick={() => mudar('generos', ativo ? form.generos.filter((x) => x !== g) : [...form.generos, g])}
              >
                {g}
              </button>
            );
          })}
        </div>
      </div>

      <div className={styles.botoes}>
        <button type="button" className="btn btn-outline" onClick={() => navegar('perfil', { userId: usuario.id })}>
          Cancelar
        </button>
        <button type="submit" className="btn btn-primary" disabled={salvando}>
          {salvando ? 'Salvando...' : 'Salvar'}
        </button>
      </div>
    </form>
  );
}

/* ---------- Gosto musical (favoritos por busca) ---------- */

function SecaoGosto({ usuario, navegar }) {
  const { avisar } = useUi();
  const [artistas, setArtistas] = useState(null);
  const [albuns, setAlbuns] = useState([]);
  const [musicas, setMusicas] = useState([]);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    let ativo = true;
    dados
      .buscarMeuPerfil(usuario)
      .then((p) =>
        Promise.all([
          dados.carregarFavoritos(p.artistasFavoritos, 'ARTISTA'),
          dados.carregarFavoritos(p.albunsFavoritos, 'ALBUM'),
          dados.carregarFavoritos(p.musicasFavoritas, 'MUSICA'),
        ]),
      )
      .then(([a, al, m]) => {
        if (!ativo) return;
        setArtistas(a);
        setAlbuns(al);
        setMusicas(m);
      })
      .catch(() => ativo && setArtistas([]));
    return () => {
      ativo = false;
    };
  }, [usuario]);

  if (!artistas) return <p className={styles.carregando}>Carregando...</p>;

  const salvar = async () => {
    setSalvando(true);
    try {
      await dados.atualizarPerfil(usuario, {
        artistasFavoritos: paraTexto(artistas),
        albunsFavoritos: paraTexto(albuns),
        musicasFavoritas: paraTexto(musicas),
      });
      avisar('Favoritos salvos');
    } catch (err) {
      avisar(err.message || 'Não foi possível salvar. Tente de novo.', { tipo: 'erro' });
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className={styles.cartao}>
      <h2>Gosto musical</h2>
      <p className={styles.descricao}>Pesquise e escolha até 5 de cada. Eles aparecem em destaque no seu perfil.</p>

      <BuscaFavoritos tipo="ARTISTA" titulo="Artistas favoritos" placeholder="Buscar artista" itens={artistas} onChange={setArtistas} />
      <BuscaFavoritos tipo="ALBUM" titulo="Álbuns favoritos" placeholder="Buscar álbum" itens={albuns} onChange={setAlbuns} />
      <BuscaFavoritos tipo="MUSICA" titulo="Músicas favoritas" placeholder="Buscar música" itens={musicas} onChange={setMusicas} />

      <div className={styles.botoes}>
        <button type="button" className="btn btn-outline" onClick={() => navegar('perfil', { userId: usuario.id })}>
          Ver no perfil
        </button>
        <button type="button" className="btn btn-primary" onClick={salvar} disabled={salvando}>
          {salvando ? 'Salvando...' : 'Salvar'}
        </button>
      </div>
    </div>
  );
}

/* ---------- Aparência ---------- */

const OPCOES_TEMA = [
  { id: 'claro', rotulo: 'Claro', texto: 'Fundo branco e texto escuro.' },
  { id: 'escuro', rotulo: 'Escuro', texto: 'Fundo quase preto. Mais confortável à noite.' },
  { id: 'sistema', rotulo: 'Usar o do sistema', texto: 'Segue a configuração do computador ou celular.' },
];

function MiniTela({ tipo }) {
  return (
    <div className={`${styles.mini} ${styles[`mini_${tipo}`]}`} aria-hidden="true">
      <span className={styles.miniBarra} />
      <div className={styles.miniGrade}>
        {[38, 52, 30, 46, 40].map((h, i) => (
          <span key={i} style={{ height: h }} />
        ))}
      </div>
    </div>
  );
}

function SecaoAparencia() {
  const { tema, mudarTema } = useTema();
  return (
    <div className={styles.cartao}>
      <h2>Aparência</h2>
      <p className={styles.descricao}>Escolha como o RiffReview aparece para você. A mudança vale na hora, sem precisar salvar.</p>
      <div className={styles.temas} role="radiogroup" aria-label="Tema">
        {OPCOES_TEMA.map((op) => (
          <button
            key={op.id}
            type="button"
            role="radio"
            aria-checked={tema === op.id}
            className={`${styles.tema} ${tema === op.id ? styles.temaAtivo : ''}`}
            onClick={() => mudarTema(op.id)}
          >
            <MiniTela tipo={op.id} />
            <span className={styles.temaRotulo}>
              <span className={styles.radio} />
              {op.rotulo}
            </span>
            <span className={styles.temaTexto}>{op.texto}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- Conta ---------- */

function SecaoConta({ usuario, navegar }) {
  const { atualizarSessao, sair } = useAuth();
  const { avisar } = useUi();
  const [conta, setConta] = useState(usuario);
  // Qual formulário está aberto: 'nome', 'email', 'senha', 'excluir' ou null
  const [aberto, setAberto] = useState(null);

  // Data e versão do aceite vêm do /me (a sessão de quem entrou antes pode não ter)
  useEffect(() => {
    let ativo = true;
    dados
      .buscarMeuPerfil(usuario)
      .then((p) => ativo && p && setConta(p))
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [usuario]);

  const aceiteEm = conta.termosAceitosEm ? new Date(conta.termosAceitosEm) : null;
  const versaoAceita = conta.versaoTermosAceitos;
  const fechar = () => setAberto(null);

  const sairDaConta = () => {
    sair();
    navegar('inicio');
  };

  return (
    <div className={styles.cartao}>
      <h2>Conta</h2>

      {/* Nome do cadastro */}
      <div className={styles.linhaConta}>
        <div>
          <span className={styles.rotulo}>Nome do cadastro</span>
          <p className={styles.valorConta}>{conta.nome || usuario.nome}</p>
          <span className={styles.ajuda}>Só você vê. Para trocar, confirme com a sua senha.</span>
        </div>
        {aberto !== 'nome' && (
          <button type="button" className="btn btn-outline" onClick={() => setAberto('nome')}>
            Alterar nome
          </button>
        )}
      </div>
      {aberto === 'nome' && (
        <FormNome
          usuario={usuario}
          nomeAtual={conta.nome || usuario.nome || ''}
          onCancelar={fechar}
          onSalvo={(nome) => {
            atualizarSessao({ ...usuario, nome });
            setConta((c) => ({ ...c, nome }));
            fechar();
            avisar('Nome alterado');
          }}
        />
      )}

      {/* E-mail */}
      <div className={styles.linhaConta}>
        <div>
          <span className={styles.rotulo}>E-mail</span>
          <p className={styles.valorConta}>{conta.email || usuario.email}</p>
          <span className={styles.ajuda}>Usado para entrar. Não aparece para ninguém. Para trocar, confirme o novo endereço com um código.</span>
        </div>
        {aberto !== 'email' && (
          <button type="button" className="btn btn-outline" onClick={() => setAberto('email')}>
            Alterar e-mail
          </button>
        )}
      </div>
      {aberto === 'email' && (
        <FormEmail
          usuario={usuario}
          onCancelar={fechar}
          onSalvo={(email) => {
            atualizarSessao({ ...usuario, email });
            setConta((c) => ({ ...c, email }));
            fechar();
            avisar('E-mail alterado');
          }}
        />
      )}

      {/* Senha */}
      <div className={styles.linhaConta}>
        <div>
          <span className={styles.rotulo}>Senha</span>
          <p className={styles.valorConta}>••••••••</p>
        </div>
        {aberto !== 'senha' && (
          <button type="button" className="btn btn-outline" onClick={() => setAberto('senha')}>
            Alterar senha
          </button>
        )}
      </div>
      {aberto === 'senha' && (
        <FormSenha
          usuario={usuario}
          onCancelar={fechar}
          onSalvo={() => {
            fechar();
            avisar('Senha alterada');
          }}
        />
      )}

      {/* Termos */}
      <div className={styles.campo}>
        <span className={styles.rotulo}>Termos e privacidade</span>
        <p className={styles.descricao}>
          {aceiteEm
            ? `Você aceitou os Termos de uso e a Política de privacidade${versaoAceita ? ` (versão ${versaoAceita})` : ''} em ${aceiteEm.toLocaleDateString('pt-BR')}.`
            : 'Você aceitou os Termos de uso e a Política de privacidade ao criar a conta.'}
          {versaoAceita && versaoAceita !== VERSAO_TERMOS && ` A versão atual é a ${VERSAO_TERMOS}.`}
        </p>
        <div className={styles.linksTermos}>
          <button type="button" className={styles.linkTermo} onClick={() => navegar('termos')}>
            Ler os Termos de uso
          </button>
          <button type="button" className={styles.linkTermo} onClick={() => navegar('termos', { secao: 'privacidade' })}>
            Ler a Política de privacidade
          </button>
        </div>
      </div>

      {/* Sair */}
      <div className={styles.linhaConta}>
        <div>
          <span className={styles.rotulo}>Sair</span>
          <p className={styles.descricao}>Encerra a sessão neste navegador.</p>
        </div>
        <button type="button" className="btn btn-outline" onClick={sairDaConta}>
          <LogOut size={16} aria-hidden="true" /> Sair da conta
        </button>
      </div>

      {/* Excluir */}
      <div className={styles.zonaPerigo}>
        <div className={styles.linhaConta}>
          <div>
            <span className={styles.rotulo}>Excluir conta</span>
            <p className={styles.descricao}>
              Apaga a conta, o perfil, as avaliações, os comentários, os votos e quem você segue. Não dá para desfazer.
            </p>
          </div>
          {aberto !== 'excluir' && (
            <button type="button" className={styles.botaoPerigo} onClick={() => setAberto('excluir')}>
              Excluir conta
            </button>
          )}
        </div>
        {aberto === 'excluir' && (
          <FormExcluir
            usuario={usuario}
            onCancelar={fechar}
            onExcluida={() => {
              sairDaConta();
              avisar('Sua conta foi excluída.');
            }}
          />
        )}
      </div>
    </div>
  );
}

/** Erro que veio da API ou do modo de exemplo, para mostrar embaixo do formulário. */
const mensagemDe = (err) => err?.message || 'Não deu para salvar agora. Tente de novo.';

/**
 * Troca de e-mail em dois passos. 1) novo e-mail + senha: o servidor manda um código para o novo
 * endereço. 2) o código: só aí o e-mail muda. Antes disso nada é alterado na conta.
 */
function FormEmail({ usuario, onCancelar, onSalvo }) {
  const [novoEmail, setNovoEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  // Depois que o código sai: { email, reenvioEmSegundos }
  const [codigo, setCodigo] = useState(null);
  const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(novoEmail.trim());

  const pedirCodigo = async (e) => {
    e.preventDefault();
    if (!emailValido) return setErro('Digite um e-mail válido.');
    if (novoEmail.trim().toLowerCase() === (usuario.email || '').toLowerCase()) return setErro('Esse já é o seu e-mail.');
    if (!senha) return setErro('Digite sua senha atual.');
    setEnviando(true);
    setErro('');
    try {
      const resposta = await dados.solicitarTrocaEmail(usuario, novoEmail, senha);
      setCodigo({ email: novoEmail.trim().toLowerCase(), reenvioEmSegundos: resposta?.reenvioEmSegundos ?? 60 });
    } catch (err) {
      setErro(mensagemDe(err));
    } finally {
      setEnviando(false);
    }
  };

  const confirmar = async (digitado) => {
    const salvo = await dados.confirmarTrocaEmail(usuario, codigo.email, digitado);
    onSalvo(salvo?.email || codigo.email);
  };

  if (codigo) {
    return (
      <div className={`${styles.formConta} ${styles.passoCodigo}`}>
        <VerificacaoCodigo
          tituloComo="h3"
          titulo="Confirme o novo e-mail"
          descricao="Digite o código de 4 números que enviamos para"
          email={codigo.email}
          rotuloBotao="Confirmar e trocar e-mail"
          reenvioInicial={codigo.reenvioEmSegundos}
          avisoInicial="Código enviado. Seu e-mail só muda depois que você confirmar."
          onConfirmar={confirmar}
          onReenviar={() => dados.solicitarTrocaEmail(usuario, codigo.email, senha)}
          onVoltar={() => setCodigo(null)}
          rotuloVoltar="Usar outro e-mail"
        />
        <div className={styles.botoes}>
          <button type="button" className="btn btn-outline" onClick={onCancelar}>
            Cancelar
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className={styles.formConta} onSubmit={pedirCodigo} noValidate>
      <Campo id="conta-email" rotulo="Novo e-mail" ajuda="Vamos mandar um código para esse endereço.">
        <input id="conta-email" type="email" value={novoEmail} autoComplete="email" autoFocus onChange={(e) => setNovoEmail(e.target.value)} />
      </Campo>
      <Campo id="conta-email-senha" rotulo="Senha atual" ajuda="Para confirmar que é você.">
        <input id="conta-email-senha" type="password" value={senha} autoComplete="current-password" onChange={(e) => setSenha(e.target.value)} />
      </Campo>
      {erro && <p className={styles.erro} role="alert">{erro}</p>}
      <div className={styles.botoes}>
        <button type="button" className="btn btn-outline" onClick={onCancelar}>
          Cancelar
        </button>
        <button type="submit" className="btn btn-primary" disabled={enviando}>
          {enviando ? 'Enviando...' : 'Enviar código'}
        </button>
      </div>
    </form>
  );
}

/** Troca o nome do cadastro. A senha atual confirma que é a própria pessoa. */
function FormNome({ usuario, nomeAtual, onCancelar, onSalvo }) {
  const [nome, setNome] = useState(nomeAtual);
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  const salvar = async (e) => {
    e.preventDefault();
    const limpo = nome.trim().replace(/\s+/g, ' ');
    if (limpo.length < 2) return setErro('Digite o nome do cadastro.');
    if (limpo === nomeAtual.trim()) return setErro('Esse já é o nome da sua conta.');
    if (!senha) return setErro('Digite sua senha atual.');
    setSalvando(true);
    setErro('');
    try {
      const salvo = await dados.alterarNome(usuario, limpo, senha);
      onSalvo(salvo?.nome || limpo);
    } catch (err) {
      setErro(mensagemDe(err));
      setSalvando(false);
    }
  };

  return (
    <form className={styles.formConta} onSubmit={salvar} noValidate>
      <Campo id="conta-nome" rotulo="Novo nome do cadastro">
        <input id="conta-nome" value={nome} maxLength={120} autoComplete="name" autoFocus onChange={(e) => setNome(e.target.value)} />
      </Campo>
      <Campo id="conta-nome-senha" rotulo="Senha atual" ajuda="Para confirmar que é você.">
        <input id="conta-nome-senha" type="password" value={senha} autoComplete="current-password" onChange={(e) => setSenha(e.target.value)} />
      </Campo>
      {erro && <p className={styles.erro} role="alert">{erro}</p>}
      <div className={styles.botoes}>
        <button type="button" className="btn btn-outline" onClick={onCancelar}>
          Cancelar
        </button>
        <button type="submit" className="btn btn-primary" disabled={salvando}>
          {salvando ? 'Salvando...' : 'Salvar nome'}
        </button>
      </div>
    </form>
  );
}

function FormSenha({ usuario, onCancelar, onSalvo }) {
  const [form, setForm] = useState({ atual: '', nova: '', confirmar: '' });
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const mudar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });
  const erroNova = form.nova ? dados.erroDaSenha(form.nova) : '';
  const erroConfirmar = form.confirmar && form.confirmar !== form.nova ? 'As senhas não são iguais.' : '';

  const salvar = async (e) => {
    e.preventDefault();
    if (!form.atual) return setErro('Digite sua senha atual.');
    const problema = dados.erroDaSenha(form.nova) || (form.confirmar !== form.nova ? 'As senhas não são iguais.' : '');
    if (problema) return setErro(problema);
    setSalvando(true);
    setErro('');
    try {
      await dados.alterarSenha(usuario, form.atual, form.nova);
      onSalvo();
    } catch (err) {
      setErro(mensagemDe(err));
      setSalvando(false);
    }
  };

  return (
    <form className={styles.formConta} onSubmit={salvar} noValidate>
      <Campo id="conta-senha-atual" rotulo="Senha atual">
        <input id="conta-senha-atual" type="password" value={form.atual} autoComplete="current-password" autoFocus onChange={mudar('atual')} />
      </Campo>
      <Campo id="conta-senha-nova" rotulo="Nova senha" ajuda="Pelo menos 8 caracteres, com letras e números." erro={erroNova}>
        <input id="conta-senha-nova" type="password" value={form.nova} autoComplete="new-password" onChange={mudar('nova')} />
      </Campo>
      <Campo id="conta-senha-confirmar" rotulo="Confirmar nova senha" erro={erroConfirmar}>
        <input id="conta-senha-confirmar" type="password" value={form.confirmar} autoComplete="new-password" onChange={mudar('confirmar')} />
      </Campo>
      {erro && <p className={styles.erro} role="alert">{erro}</p>}
      <div className={styles.botoes}>
        <button type="button" className="btn btn-outline" onClick={onCancelar}>
          Cancelar
        </button>
        <button type="submit" className="btn btn-primary" disabled={salvando}>
          {salvando ? 'Salvando...' : 'Salvar senha'}
        </button>
      </div>
    </form>
  );
}

function FormExcluir({ usuario, onCancelar, onExcluida }) {
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [excluindo, setExcluindo] = useState(false);

  const excluir = async (e) => {
    e.preventDefault();
    if (!senha) return setErro('Digite sua senha para confirmar.');
    setExcluindo(true);
    setErro('');
    try {
      await dados.excluirConta(usuario, senha);
      onExcluida();
    } catch (err) {
      setErro(mensagemDe(err));
      setExcluindo(false);
    }
  };

  return (
    <form className={styles.formConta} onSubmit={excluir} noValidate>
      <p className={styles.avisoPerigo}>Tem certeza? Tudo o que você publicou vai sumir para todo mundo.</p>
      <Campo id="conta-excluir-senha" rotulo="Digite sua senha para confirmar">
        <input id="conta-excluir-senha" type="password" value={senha} autoComplete="current-password" autoFocus onChange={(e) => setSenha(e.target.value)} />
      </Campo>
      {erro && <p className={styles.erro} role="alert">{erro}</p>}
      <div className={styles.botoes}>
        <button type="button" className="btn btn-outline" onClick={onCancelar}>
          Cancelar
        </button>
        <button type="submit" className={styles.botaoPerigo} disabled={excluindo}>
          {excluindo ? 'Excluindo...' : 'Excluir minha conta'}
        </button>
      </div>
    </form>
  );
}

function Campo({ id, rotulo, ajuda, erro, children }) {
  return (
    <div className={`${styles.campo} ${erro ? styles.campoErro : ''}`}>
      <label htmlFor={id} className={styles.rotulo}>
        {rotulo}
      </label>
      {children}
      {(erro || ajuda) && <span className={erro ? styles.erro : styles.ajuda}>{erro || ajuda}</span>}
    </div>
  );
}
