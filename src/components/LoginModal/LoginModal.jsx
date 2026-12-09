import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import './LoginModal.css';

/**
 * Popup de Login (PDF pág. 4):
 * - Não é uma página separada.
 * - Aparece quando um visitante tenta avaliar, curtir ou votar.
 * - Permite entrar com conta existente ou criar uma nova conta (cadastro),
 *   continuando a ação exatamente de onde o usuário parou.
 */
export function LoginModal() {
  const { loginModalAberto, fecharLogin, entrarComEmail, cadastrar } = useAuth();
  const [modoCadastro, setModoCadastro] = useState(false);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('duda@riffreview.com');
  const [bio, setBio] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  if (!loginModalAberto) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro('');
    setCarregando(true);

    try {
      if (modoCadastro) {
        await cadastrar({
          nome,
          email,
          bio,
          artistasFavoritos: '',
          albunsFavoritos: '',
          musicasFavoritas: '',
        });
      } else {
        await entrarComEmail(email);
      }
    } catch (err) {
      setErro(err.message || 'Não foi possível concluir o acesso.');
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="rr-login-backdrop" onClick={fecharLogin} role="dialog" aria-modal="true">
      <div className="rr-login-modal" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="rr-login-close"
          onClick={fecharLogin}
          aria-label="Fechar popup de login"
        >
          ✕
        </button>

        <h2 className="rr-login-title">
          {modoCadastro ? 'Criar conta no RiffReview' : 'Entre para continuar'}
        </h2>
        <p className="rr-login-subtitle">
          {modoCadastro
            ? 'Crie seu perfil para publicar avaliações e votar nos cards.'
            : 'Visitantes navegam livremente. Entre para avaliar, curtir ou votar.'}
        </p>

        <form className="rr-login-form" onSubmit={handleSubmit}>
          {modoCadastro && (
            <label className="rr-field">
              <span>Nome</span>
              <input
                type="text"
                required
                minLength={2}
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Seu nome ou apelido"
              />
            </label>
          )}

          <label className="rr-field">
            <span>E-mail</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@exemplo.com"
            />
          </label>

          {modoCadastro && (
            <label className="rr-field">
              <span>Resumo do seu gosto musical (opcional)</span>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Ex.: MPB, indie rock, jazz..."
              />
            </label>
          )}

          {erro && <p className="rr-login-error">{erro}</p>}

          <button type="submit" className="btn btn-primary" disabled={carregando}>
            {carregando
              ? 'Aguarde...'
              : modoCadastro
                ? 'Criar conta e continuar'
                : 'Entrar e continuar'}
          </button>
        </form>

        <div className="rr-login-switch">
          {modoCadastro ? (
            <button type="button" onClick={() => { setModoCadastro(false); setErro(''); }}>
              Já tem conta? Entrar por e-mail
            </button>
          ) : (
            <button type="button" onClick={() => { setModoCadastro(true); setErro(''); setEmail(''); }}>
              Ainda não tem conta? Criar conta
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
