import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import './LoginModal.css';

/**
 * Modal de autenticacao real (RF01, RF04, RF34, RNF07, RNF08).
 * Suporta login por e-mail + senha e cadastro com validacao de senha forte e aceite LGPD.
 */
export function LoginModal() {
  const { modalLoginAberto, fecharLogin, entrar, cadastrar } = useAuth();
  const [aba, setAba] = useState('entrar');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [bio, setBio] = useState('');
  const [aceitarTermos, setAceitarTermos] = useState(false);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (!modalLoginAberto) return null;

  const trocarAba = (novaAba) => {
    setAba(novaAba);
    setErro('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro('');
    setEnviando(true);

    try {
      if (aba === 'entrar') {
        await entrar(email, senha);
      } else {
        if (!aceitarTermos) {
          setErro('Aceite os Termos de Uso e a Política de Privacidade (LGPD) para continuar.');
          setEnviando(false);
          return;
        }
        await cadastrar({
          nome,
          email,
          senha,
          aceitarTermos,
          bio,
        });
      }
      setSenha('');
    } catch (err) {
      setErro(err.message || 'Não foi possível concluir a autenticação.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="rr-modal-backdrop" onClick={fecharLogin} role="dialog" aria-modal="true">
      <div className="rr-login-modal" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="rr-modal-close"
          onClick={fecharLogin}
          aria-label="Fechar janela de login"
        >
          ✕
        </button>

        <div className="rr-login-header">
          <h2>{aba === 'entrar' ? 'Entrar no RiffReview' : 'Criar sua conta'}</h2>
          <p>
            {aba === 'entrar'
              ? 'Acesse sua conta para publicar avaliações, votar e montar seu perfil.'
              : 'Cadastre-se gratuitamente para avaliar álbuns, músicas e artistas.'}
          </p>
        </div>

        <div className="rr-login-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={aba === 'entrar'}
            className={`rr-login-tab ${aba === 'entrar' ? 'active' : ''}`}
            onClick={() => trocarAba('entrar')}
          >
            Entrar
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={aba === 'cadastrar'}
            className={`rr-login-tab ${aba === 'cadastrar' ? 'active' : ''}`}
            onClick={() => trocarAba('cadastrar')}
          >
            Criar conta
          </button>
        </div>

        <form className="rr-login-form" onSubmit={handleSubmit}>
          {aba === 'cadastrar' && (
            <label className="rr-field">
              <span>Nome</span>
              <input
                type="text"
                required
                minLength={2}
                placeholder="Ex.: Paulo Everton"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
              />
            </label>
          )}

          <label className="rr-field">
            <span>E-mail</span>
            <input
              type="email"
              required
              placeholder="voce@exemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label className="rr-field">
            <span>Senha</span>
            <input
              type="password"
              required
              minLength={8}
              placeholder="••••••••"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
            />
            {aba === 'cadastrar' && (
              <span className="rr-field-hint">
                Mínimo de 8 caracteres, incluindo pelo menos 1 letra e 1 número.
              </span>
            )}
          </label>

          {aba === 'cadastrar' && (
            <>
              <label className="rr-field">
                <span>Resumo do seu gosto musical (opcional)</span>
                <input
                  type="text"
                  placeholder="Ex.: Rock alternativo, MPB, Eletrônica..."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                />
              </label>

              <label className="rr-lgpd-check">
                <input
                  type="checkbox"
                  checked={aceitarTermos}
                  onChange={(e) => setAceitarTermos(e.target.checked)}
                />
                <span>
                  Li e aceito os <strong>Termos de Uso</strong> e a{' '}
                  <strong>Política de Privacidade (LGPD)</strong> do RiffReview.
                </span>
              </label>
            </>
          )}

          {erro && <p className="rr-login-error">{erro}</p>}

          <button type="submit" className="btn btn-primary rr-login-submit" disabled={enviando}>
            {enviando
              ? 'Aguarde...'
              : aba === 'entrar'
                ? 'Entrar'
                : 'Criar conta e continuar'}
          </button>
        </form>
      </div>
    </div>
  );
}
