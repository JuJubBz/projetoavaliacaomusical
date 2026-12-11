import { useEffect, useState } from 'react';
import { MasonryGrid } from '../../components/MasonryGrid/MasonryGrid';
import { ReviewCard } from '../../components/ReviewCard/ReviewCard';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import './ProfilePage.css';

/**
 * Tela "Perfil pessoal":
 * - No topo: resumo curto do gosto musical, artistas/álbuns/músicas favoritos
 *   e botão "Compartilhar perfil" (RF31).
 * - Abaixo: grade com todas as avaliações do usuário, com controles de Editar (RF17)
 *   e Excluir com confirmação (RF18) quando o visitante for o dono do perfil.
 */
export function ProfilePage({
  userId,
  onAbrirCard,
  onEditarCard,
  onCurtirCard,
  onFeedAlterado,
  versaoFeed,
}) {
  const { usuario: usuarioLogado, atualizarSessao, sair } = useAuth();
  const [perfil, setPerfil] = useState(null);
  const [avaliacoes, setAvaliacoes] = useState([]);
  const [editando, setEditando] = useState(false);
  const [copiadoPerfil, setCopiadoPerfil] = useState(false);
  const [confirmandoId, setConfirmandoId] = useState(null);
  const [excluindoId, setExcluindoId] = useState(null);
  const [form, setForm] = useState({
    nome: '',
    email: '',
    bio: '',
    artistasFavoritos: '',
    albunsFavoritos: '',
    musicasFavoritas: '',
  });
  const [erro, setErro] = useState('');

  const ehDono = usuarioLogado && Number(usuarioLogado.id) === Number(userId);

  useEffect(() => {
    if (!userId) return;
    let ativo = true;
    setConfirmandoId(null);

    Promise.all([api.buscarUsuarioPorId(userId), api.listarAvaliacoesPorAutor(userId)])
      .then(([dadosPerfil, dadosAvaliacoes]) => {
        if (!ativo) return;
        setPerfil(dadosPerfil);
        setAvaliacoes(dadosAvaliacoes);
        setForm({
          nome: dadosPerfil.nome || '',
          email: dadosPerfil.email || '',
          bio: dadosPerfil.bio || '',
          artistasFavoritos: dadosPerfil.artistasFavoritos || '',
          albunsFavoritos: dadosPerfil.albunsFavoritos || '',
          musicasFavoritas: dadosPerfil.musicasFavoritas || '',
        });
      })
      .catch((err) => {
        if (ativo) setErro(err.message || 'Erro ao carregar perfil.');
      });

    return () => {
      ativo = false;
    };
  }, [userId, versaoFeed]);

  const handleSalvarPerfil = async (e) => {
    e.preventDefault();
    setErro('');
    try {
      const atualizado = await api.atualizarUsuario({ id: perfil.id, ...form });
      setPerfil(atualizado);
      if (ehDono) atualizarSessao(atualizado);
      setEditando(false);
    } catch (err) {
      setErro(err.message || 'Erro ao atualizar perfil.');
    }
  };

  const handleCompartilharPerfil = async () => {
    if (!perfil) return;
    const url = new URL(window.location.origin + window.location.pathname);
    url.searchParams.set('pagina', 'perfil');
    url.searchParams.set('userId', String(perfil.id));
    const link = url.toString();

    try {
      await navigator.clipboard.writeText(link);
    } catch {
      const inputTemp = document.createElement('input');
      inputTemp.value = link;
      document.body.appendChild(inputTemp);
      inputTemp.select();
      document.execCommand('copy');
      document.body.removeChild(inputTemp);
    }

    setCopiadoPerfil(true);
    setTimeout(() => setCopiadoPerfil(false), 2500);
  };

  const handleExcluirAvaliacao = async (avaliacaoId) => {
    if (!usuarioLogado) return;
    setExcluindoId(avaliacaoId);
    try {
      await api.excluirAvaliacao(avaliacaoId, usuarioLogado.id);
      setAvaliacoes((prev) => prev.filter((item) => item.id !== avaliacaoId));
      setConfirmandoId(null);
      if (onFeedAlterado) onFeedAlterado();
    } catch (err) {
      setErro(err.message || 'Erro ao excluir avaliação.');
    } finally {
      setExcluindoId(null);
    }
  };

  if (erro && !perfil) return <p className="rr-status-error">{erro}</p>;
  if (!perfil) return <p>Carregando perfil...</p>;

  return (
    <section className="rr-profile">
      <div className="rr-profile-header">
        <div className="rr-profile-avatar">{perfil.nome.charAt(0).toUpperCase()}</div>

        <div className="rr-profile-info">
          <div className="rr-profile-top-row">
            <h1>{perfil.nome}</h1>
            <div className="rr-profile-owner-actions">
              <button
                type="button"
                className="btn btn-outline rr-btn-sm"
                onClick={handleCompartilharPerfil}
              >
                {copiadoPerfil ? '✓ Link copiado!' : '🔗 Compartilhar perfil'}
              </button>
              {ehDono && (
                <>
                  <button
                    type="button"
                    className="btn btn-outline rr-btn-sm"
                    onClick={() => setEditando((prev) => !prev)}
                  >
                    {editando ? 'Cancelar' : 'Editar perfil'}
                  </button>
                  <button type="button" className="btn btn-outline rr-btn-sm" onClick={sair}>
                    Sair
                  </button>
                </>
              )}
            </div>
          </div>

          <p className="rr-profile-bio">
            {perfil.bio || 'Nenhum resumo de gosto musical informado ainda.'}
          </p>

          <div className="rr-favorites-grid">
            <div className="rr-fav-box">
              <span>Artistas favoritos</span>
              <strong>{perfil.artistasFavoritos || '—'}</strong>
            </div>
            <div className="rr-fav-box">
              <span>Álbuns favoritos</span>
              <strong>{perfil.albunsFavoritos || '—'}</strong>
            </div>
            <div className="rr-fav-box">
              <span>Músicas favoritas</span>
              <strong>{perfil.musicasFavoritas || '—'}</strong>
            </div>
          </div>
        </div>
      </div>

      {editando && ehDono && (
        <form className="rr-profile-edit-form" onSubmit={handleSalvarPerfil}>
          <h2>Editar perfil</h2>
          <div className="rr-edit-grid">
            <label className="rr-field">
              <span>Nome</span>
              <input
                type="text"
                required
                value={form.nome}
                onChange={(e) => setForm({ ...form, nome: e.target.value })}
              />
            </label>
            <label className="rr-field">
              <span>Resumo do gosto musical</span>
              <input
                type="text"
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
              />
            </label>
            <label className="rr-field">
              <span>Artistas favoritos</span>
              <input
                type="text"
                value={form.artistasFavoritos}
                onChange={(e) => setForm({ ...form, artistasFavoritos: e.target.value })}
              />
            </label>
            <label className="rr-field">
              <span>Álbuns favoritos</span>
              <input
                type="text"
                value={form.albunsFavoritos}
                onChange={(e) => setForm({ ...form, albunsFavoritos: e.target.value })}
              />
            </label>
            <label className="rr-field">
              <span>Músicas favoritas</span>
              <input
                type="text"
                value={form.musicasFavoritas}
                onChange={(e) => setForm({ ...form, musicasFavoritas: e.target.value })}
              />
            </label>
          </div>
          {erro && <p className="rr-login-error">{erro}</p>}
          <button type="submit" className="btn btn-primary">
            Salvar alterações
          </button>
        </form>
      )}

      <h2 className="rr-section-heading">Avaliações ({avaliacoes.length})</h2>
      {avaliacoes.length === 0 ? (
        <div className="empty-state">Este usuário ainda não publicou avaliações.</div>
      ) : (
        <MasonryGrid>
          {avaliacoes.map((av) => (
            <div key={av.id} className="rr-profile-card-wrap">
              <ReviewCard
                avaliacao={av}
                onAbrir={onAbrirCard}
                onCurtir={onCurtirCard}
              />

              {ehDono && (
                <div className="rr-profile-card-controls">
                  {confirmandoId === av.id ? (
                    <>
                      <span className="rr-inline-confirm-text">Excluir card?</span>
                      <button
                        type="button"
                        className="btn btn-outline"
                        disabled={excluindoId === av.id}
                        onClick={() => setConfirmandoId(null)}
                      >
                        Não
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger"
                        disabled={excluindoId === av.id}
                        onClick={() => handleExcluirAvaliacao(av.id)}
                      >
                        {excluindoId === av.id ? '...' : 'Sim'}
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() =>
                          onEditarCard ? onEditarCard(av) : onAbrirCard(av)
                        }
                      >
                        ✏️ Editar
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-outline"
                        onClick={() => setConfirmandoId(av.id)}
                      >
                        🗑️ Excluir
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
        </MasonryGrid>
      )}
    </section>
  );
}
