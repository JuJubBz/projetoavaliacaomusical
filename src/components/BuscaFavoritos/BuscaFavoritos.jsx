import { Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useUi } from '../../context/UiContext';
import * as dados from '../../services/dados';
import { Capa } from '../Capa/Capa';
import styles from './BuscaFavoritos.module.css';

const MAXIMO = 5;

/** Linha de apoio do resultado: "Gilberto Gil · 1975" ou o gênero do artista. */
const apoio = (item) => item.subtitulo || [item.artistaNome, item.ano ?? item.anoLancamento].filter(Boolean).join(' · ');

/**
 * Escolha de favoritos por busca (D6 · Gosto musical). A pessoa digita, escolhe um
 * resultado e ele entra na lista, com capa ou foto. Até 5 por tipo.
 * tipo: 'ARTISTA', 'ALBUM' ou 'MUSICA'.
 */
export function BuscaFavoritos({ tipo, titulo, placeholder, itens, onChange }) {
  const { avisar } = useUi();
  const [termo, setTermo] = useState('');
  const [resultados, setResultados] = useState([]);
  const [buscando, setBuscando] = useState(false);
  const [aberto, setAberto] = useState(false);
  const caixa = useRef(null);
  const redonda = tipo === 'ARTISTA';
  const cheio = itens.length >= MAXIMO;

  // Busca enquanto digita, esperando a pessoa parar por um instante
  useEffect(() => {
    const t = termo.trim();
    if (t.length < 2) {
      setResultados([]);
      return undefined;
    }
    let ativo = true;
    const espera = setTimeout(() => {
      setBuscando(true);
      dados
        .buscarParaFavoritos(t, tipo)
        .then((lista) => ativo && setResultados(lista.slice(0, 8)))
        .catch(() => ativo && setResultados([]))
        .finally(() => ativo && setBuscando(false));
    }, 350);
    return () => {
      ativo = false;
      clearTimeout(espera);
    };
  }, [termo, tipo]);

  useEffect(() => {
    if (!aberto) return undefined;
    const fechar = (e) => !caixa.current?.contains(e.target) && setAberto(false);
    document.addEventListener('mousedown', fechar);
    return () => document.removeEventListener('mousedown', fechar);
  }, [aberto]);

  const jaTem = (item) =>
    itens.some((i) => (i.id && i.id === item.id) || (i.deezerId && i.deezerId === item.deezerId) || i.titulo === item.titulo);

  const escolher = async (item) => {
    if (cheio || jaTem(item)) return;
    try {
      const salvo = await dados.guardarFavorito({ ...item, tipo: item.tipo || tipo });
      onChange([...itens, { ...item, ...salvo }]);
      setTermo('');
      setResultados([]);
      setAberto(false);
    } catch {
      avisar('Não deu para adicionar agora. Tente de novo.', { tipo: 'erro' });
    }
  };

  const remover = (indice) => onChange(itens.filter((_, i) => i !== indice));

  return (
    <div className={styles.bloco}>
      <div className={styles.topo}>
        <span className={styles.titulo}>{titulo}</span>
        <span className={styles.contador}>
          {itens.length}/{MAXIMO}
        </span>
      </div>

      {itens.length > 0 && (
        <ul className={styles.escolhidos}>
          {itens.map((item, i) => (
            <li key={`${item.id ?? item.titulo}-${i}`} className={styles.escolhido}>
              <Capa url={item.capaUrl} cor={item.cor} redonda={redonda} className={`${styles.miniCapa} ${redonda ? '' : styles.quadrada}`} />
              <span className={styles.nome}>{item.titulo}</span>
              <button type="button" className={styles.remover} onClick={() => remover(i)} aria-label={`Tirar ${item.titulo}`}>
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className={styles.busca} ref={caixa}>
        <Search size={16} aria-hidden="true" />
        <input
          value={termo}
          onChange={(e) => {
            setTermo(e.target.value);
            setAberto(true);
          }}
          onFocus={() => setAberto(true)}
          placeholder={cheio ? `Você já escolheu ${MAXIMO}. Tire um para trocar.` : placeholder}
          disabled={cheio}
          aria-label={placeholder}
        />
        {aberto && termo.trim().length >= 2 && (
          <ul className={styles.resultados} role="listbox">
            {buscando && <li className={styles.aviso}>Buscando...</li>}
            {!buscando && resultados.length === 0 && <li className={styles.aviso}>Nada encontrado para “{termo.trim()}”</li>}
            {!buscando &&
              resultados.map((item) => {
                const repetido = jaTem(item);
                return (
                  <li key={item.id ?? item.deezerId ?? item.titulo}>
                    <button type="button" className={styles.resultado} onClick={() => escolher(item)} disabled={repetido} role="option" aria-selected={repetido}>
                      <Capa url={item.capaUrl} cor={item.cor} redonda={redonda} className={styles.miniCapa} />
                      <span className={styles.resultadoTexto}>
                        <strong>{item.titulo}</strong>
                        <span>{repetido ? 'Já está na lista' : apoio(item)}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
          </ul>
        )}
      </div>
    </div>
  );
}
