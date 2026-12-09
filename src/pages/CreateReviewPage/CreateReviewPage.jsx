import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import './CreateReviewPage.css';

/**
 * Tela "Criar avaliação" (PDF pág. 3):
 * - Escolher a obra (já vem preenchida se o usuário veio de um Card aberto ou Perfil de artista).
 * - Dar a nota de 1 a 5 estrelas.
 * - Escrever o texto da opinião e publicar -> redireciona para o Perfil pessoal.
 */
export function CreateReviewPage({ obraIdInicial, onPublicado, onCancelar }) {
  const { usuario, exigirLogin } = useAuth();
  const [obras, setObras] = useState([]);
  const [obraId, setObraId] = useState(obraIdInicial ? String(obraIdInicial) : '');
  const [nota, setNota] = useState(5);
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    api
      .listarObras()
      .then((lista) => {
        setObras(lista);
        if (!obraIdInicial && lista.length > 0 && !obraId) {
          setObraId(String(lista[0].id));
        }
      })
      .catch(() => setObras([]));
  }, [obraIdInicial]);

  useEffect(() => {
    if (obraIdInicial) {
      setObraId(String(obraIdInicial));
    }
  }, [obraIdInicial]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro('');

    if (!usuario) {
      exigirLogin(() => {});
      return;
    }

    setEnviando(true);
    try {
      await api.criarAvaliacao({
        autorId: usuario.id,
        obraId: Number(obraId),
        nota: Number(nota),
        texto,
      });
      onPublicado(usuario.id);
    } catch (err) {
      setErro(err.message || 'Erro ao publicar avaliação.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section className="rr-create-review">
      <div className="rr-create-card">
        <h1 className="page-title">Criar avaliação</h1>
        <p className="page-subtitle">
          Compartilhe sua opinião sobre uma música ou álbum com a comunidade.
        </p>

        <form className="rr-create-form" onSubmit={handleSubmit}>
          <label className="rr-field">
            <span>Obra (Música ou Álbum)</span>
            <select value={obraId} onChange={(e) => setObraId(e.target.value)} required>
              {obras.map((obra) => (
                <option key={obra.id} value={obra.id}>
                  {obra.titulo} — {obra.artistaNome} ({obra.tipo})
                </option>
              ))}
            </select>
          </label>

          <div className="rr-field">
            <span>Nota (1 a 5 estrelas)</span>
            <div className="rr-star-picker" role="radiogroup" aria-label="Nota em estrelas">
              {[1, 2, 3, 4, 5].map((valor) => (
                <button
                  key={valor}
                  type="button"
                  className={`rr-star-btn ${valor <= nota ? 'selected' : ''}`}
                  onClick={() => setNota(valor)}
                  aria-label={`${valor} estrelas`}
                >
                  ★
                </button>
              ))}
              <span className="rr-star-label">{nota} de 5</span>
            </div>
          </div>

          <label className="rr-field">
            <span>Sua opinião</span>
            <textarea
              rows={5}
              required
              minLength={5}
              maxLength={1500}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="O que achou da produção, letra, melodia ou atmosfera?"
            />
          </label>

          {erro && <p className="rr-login-error">{erro}</p>}

          <div className="rr-create-actions">
            <button type="button" className="btn btn-outline" onClick={onCancelar}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={enviando}>
              {enviando ? 'Publicando...' : 'Publicar avaliação'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
