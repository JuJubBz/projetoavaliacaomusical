import { FileText, ShieldCheck } from 'lucide-react';
import styles from './TermosPage.module.css';

/** Mesma versão que o back-end grava no cadastro (UsuarioService.VERSAO_TERMOS_ATUAL). */
export const VERSAO_TERMOS = '1.0';
const ATUALIZADO_EM = '12 de dezembro de 2026';

const ABAS = [
  { id: 'termos', rotulo: 'Termos de uso', Icone: FileText },
  { id: 'privacidade', rotulo: 'Política de privacidade', Icone: ShieldCheck },
];

/**
 * RF34 · Termos de uso e Política de privacidade (LGPD, Lei 13.709/2018).
 * Aberta pelo link do cadastro (em outra aba, para não perder o formulário) e pelas Configurações.
 * ?pagina=termos abre os Termos; ?pagina=termos&secao=privacidade abre a Política.
 */
export function TermosPage({ secao, navegar }) {
  const aba = secao === 'privacidade' ? 'privacidade' : 'termos';

  return (
    <article className={styles.pagina}>
      <header className={styles.topo}>
        <h1>{aba === 'termos' ? 'Termos de uso' : 'Política de privacidade'}</h1>
        <p className={styles.versao}>
          Versão {VERSAO_TERMOS} · Atualizada em {ATUALIZADO_EM}
        </p>
        <div className={styles.abas} role="tablist" aria-label="Documentos">
          {ABAS.map(({ id, rotulo, Icone }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={aba === id}
              className={`${styles.aba} ${aba === id ? styles.abaAtiva : ''}`}
              onClick={() => navegar('termos', id === 'termos' ? {} : { secao: id })}
            >
              <Icone size={16} aria-hidden="true" /> {rotulo}
            </button>
          ))}
        </div>
      </header>

      <div className={styles.texto} role="tabpanel">
        {aba === 'termos' ? <Termos navegar={navegar} /> : <Privacidade navegar={navegar} />}
      </div>
    </article>
  );
}

function Termos({ navegar }) {
  return (
    <>
      <p>
        O RiffReview é um projeto acadêmico do curso de Análise e Desenvolvimento de Sistemas do IFBA, Campus Irecê.
        É um lugar para avaliar músicas, álbuns e artistas e ler o que outras pessoas acharam. Ao criar uma conta, você
        concorda com estes termos.
      </p>

      <h2>1. Sua conta</h2>
      <ul>
        <li>Para criar uma conta você precisa de um e-mail válido e de uma senha com pelo menos 8 caracteres, com letras e números.</li>
        <li>A senha é sua. Não a compartilhe. Depois de 5 tentativas erradas seguidas, o login fica bloqueado por 15 minutos.</li>
        <li>O nome público, o @, a foto e a bio aparecem para todo mundo. O e-mail e o nome do cadastro, não.</li>
      </ul>

      <h2>2. O que você publica</h2>
      <ul>
        <li>Avaliações, comentários e votos são seus e ficam visíveis para qualquer pessoa, mesmo sem conta.</li>
        <li>Você pode editar ou excluir suas avaliações e comentários quando quiser.</li>
        <li>
          Ao publicar, você permite que o RiffReview mostre esse conteúdo no site, no seu perfil, na busca e nas páginas
          de obras e artistas.
        </li>
      </ul>

      <h2>3. O que não pode</h2>
      <ul>
        <li>Ofender, ameaçar ou expor outras pessoas.</li>
        <li>Publicar discurso de ódio, conteúdo sexual, spam ou propaganda.</li>
        <li>Fingir ser outra pessoa ou usar o nome de um artista para enganar.</li>
        <li>Tentar acessar a conta de outra pessoa ou atrapalhar o funcionamento do site.</li>
      </ul>
      <p>Conteúdo que quebre essas regras pode ser removido, e a conta pode ser suspensa.</p>

      <h2>4. Músicas e prévias</h2>
      <p>
        Capas, nomes e trechos de 30 segundos vêm do Deezer. Eles pertencem aos artistas e gravadoras e aparecem aqui só
        para ilustrar as avaliações. O RiffReview não vende nem distribui músicas.
      </p>

      <h2>5. Limites do serviço</h2>
      <p>
        Por ser um projeto acadêmico, o site pode ficar fora do ar, mudar ou ser encerrado. As opiniões publicadas são de
        quem escreveu, não da equipe.
      </p>

      <h2>6. Mudanças nestes termos</h2>
      <p>
        Se os termos mudarem, a versão e a data no topo desta página mudam também. Guardamos qual versão você aceitou e
        quando.
      </p>

      <p className={styles.rodape}>
        Como tratamos seus dados está na{' '}
        <button type="button" className={styles.link} onClick={() => navegar('termos', { secao: 'privacidade' })}>
          Política de privacidade
        </button>
        .
      </p>
    </>
  );
}

function Privacidade({ navegar }) {
  return (
    <>
      <p>
        Esta política explica quais dados o RiffReview guarda, para quê e quais são os seus direitos pela Lei Geral de
        Proteção de Dados (LGPD, Lei 13.709/2018).
      </p>

      <h2>1. Dados que guardamos</h2>
      <table className={styles.tabela}>
        <thead>
          <tr>
            <th scope="col">Dado</th>
            <th scope="col">Para quê</th>
            <th scope="col">Quem vê</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Nome do cadastro e e-mail</td>
            <td data-rotulo="Para quê">Entrar na conta e identificar você</td>
            <td data-rotulo="Quem vê">Só você</td>
          </tr>
          <tr>
            <td>Senha</td>
            <td data-rotulo="Para quê">Entrar na conta. Guardamos só uma versão embaralhada (hash BCrypt), nunca a senha em si</td>
            <td data-rotulo="Quem vê">Ninguém</td>
          </tr>
          <tr>
            <td>Nome público, @, foto, bio, gêneros e favoritos</td>
            <td data-rotulo="Para quê">Montar o seu perfil</td>
            <td data-rotulo="Quem vê">Todo mundo</td>
          </tr>
          <tr>
            <td>Avaliações, comentários, votos e curtidas</td>
            <td data-rotulo="Para quê">Funcionamento da rede</td>
            <td data-rotulo="Quem vê">Todo mundo</td>
          </tr>
          <tr>
            <td>Quem você segue e os artistas que segue</td>
            <td data-rotulo="Para quê">Montar o Início e mostrar amigos</td>
            <td data-rotulo="Quem vê">Todo mundo</td>
          </tr>
          <tr>
            <td>Data e versão em que aceitou estes termos</td>
            <td data-rotulo="Para quê">Provar o seu consentimento</td>
            <td data-rotulo="Quem vê">Só você e a equipe</td>
          </tr>
          <tr>
            <td>Tentativas de login erradas</td>
            <td data-rotulo="Para quê">Bloquear quem tenta adivinhar senhas</td>
            <td data-rotulo="Quem vê">Ninguém</td>
          </tr>
        </tbody>
      </table>
      <p>Não pedimos CPF, telefone, endereço nem dados de pagamento.</p>

      <h2>2. Base legal</h2>
      <p>
        Usamos seus dados com o seu consentimento, dado ao marcar a caixa no cadastro (art. 7º, I), e para prestar o
        serviço que você pediu ao criar a conta (art. 7º, V).
      </p>

      <h2>3. O que fica no seu navegador</h2>
      <ul>
        <li>O token de acesso, que vale por 24 horas, e os dados da sessão (nome e e-mail). Os dois são apagados quando você sai da conta.</li>
        <li>O tema escolhido (claro ou escuro).</li>
        <li>Quando o servidor está fora do ar, o que você faz no modo de exemplo.</li>
      </ul>
      <p>Não usamos cookies de propaganda nem ferramentas de rastreamento.</p>

      <h2>4. Com quem os dados são compartilhados</h2>
      <ul>
        <li>Supabase, onde fica o banco de dados.</li>
        <li>O serviço que hospeda o site e a API.</li>
        <li>
          Deezer: a busca de músicas passa pela nossa API, mas as prévias de 30 segundos tocam direto do Deezer, que
          recebe o endereço de internet de quem dá o play.
        </li>
      </ul>
      <p>Não vendemos nem alugamos seus dados.</p>

      <h2>5. Seus direitos (art. 18)</h2>
      <ul>
        <li>Saber quais dados temos sobre você e receber uma cópia.</li>
        <li>Corrigir dados errados. Perfil, e-mail e senha você muda sozinho em Configurações.</li>
        <li>Pedir que seus dados sejam apagados e retirar o consentimento a qualquer momento.</li>
        <li>Saber com quem seus dados foram compartilhados.</li>
      </ul>
      <p>
        Para excluir a conta, vá em Configurações, depois Conta, e confirme com a sua senha. Para os outros direitos,
        fale com a equipe do projeto no IFBA, Campus Irecê.
      </p>

      <h2>6. Por quanto tempo</h2>
      <p>
        Os dados ficam guardados enquanto a conta existir. Quando você exclui a conta, apagamos na hora a conta e o que
        está ligado a ela: avaliações, comentários, votos, curtidas e seguidores.
      </p>

      <h2>7. Segurança</h2>
      <p>
        Senhas são guardadas com BCrypt, as ações que gravam dados exigem um token de acesso, e o e-mail nunca aparece em
        perfis nem na busca.
      </p>

      <p className={styles.rodape}>
        As regras de uso do site estão nos{' '}
        <button type="button" className={styles.link} onClick={() => navegar('termos')}>
          Termos de uso
        </button>
        .
      </p>
    </>
  );
}
