import { useEffect, useRef, useState } from 'react';
import styles from './Auth.module.css';

const VAZIO = ['', '', '', ''];

/** "0:45" */
function formatarTempo(segundos) {
  const m = Math.floor(segundos / 60);
  const s = String(segundos % 60).padStart(2, '0');
  return `${m}:${s}`;
}

/**
 * Tela do código de 4 dígitos, usada no cadastro e na recuperação de senha.
 * Quatro campos: avança sozinho ao digitar, volta com Backspace, aceita colar o código inteiro
 * e o preenchimento automático do celular. Com os 4 números, confirma sozinha.
 *
 * onConfirmar(codigo) faz a chamada e lança erro com a mensagem a mostrar.
 * onReenviar() pede outro código e devolve { reenvioEmSegundos }.
 * tituloComo troca o h1 por outro nível quando a tela fica dentro de uma página (ex.: Configurações).
 */
export function VerificacaoCodigo({
  titulo,
  email,
  descricao,
  rotuloBotao = 'Confirmar',
  reenvioInicial = 60,
  avisoInicial = '',
  erroInicial = '',
  onConfirmar,
  onReenviar,
  onVoltar,
  rotuloVoltar = 'Usar outro e-mail',
  tituloComo: Titulo = 'h1',
}) {
  const [digitos, setDigitos] = useState(VAZIO);
  const [erro, setErro] = useState(erroInicial);
  const [aviso, setAviso] = useState(avisoInicial);
  const [enviando, setEnviando] = useState(false);
  const [reenviando, setReenviando] = useState(false);
  const [espera, setEspera] = useState(reenvioInicial);
  const campos = useRef([]);
  // Depois de um código errado, volta o foco para o primeiro campo quando ele estiver liberado
  const focarNoInicio = useRef(false);

  // Contagem para liberar o "Reenviar código" (o servidor também confere o intervalo)
  useEffect(() => {
    if (espera <= 0) return undefined;
    const relogio = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(relogio);
  }, [espera]);

  const focar = (indice) => campos.current[Math.max(0, Math.min(3, indice))]?.focus();

  useEffect(() => {
    if (enviando || !focarNoInicio.current) return;
    focarNoInicio.current = false;
    campos.current[0]?.focus();
  }, [enviando]);

  const confirmar = async (lista = digitos) => {
    const codigo = lista.join('');
    if (codigo.length < 4 || enviando) {
      if (codigo.length < 4) setErro('Digite os 4 números do código.');
      return;
    }
    setEnviando(true);
    setErro('');
    setAviso('');
    try {
      await onConfirmar(codigo);
    } catch (err) {
      setErro(err.message || 'Não deu para confirmar o código. Tente de novo.');
      // Limpa para a pessoa digitar de novo, sem precisar apagar número por número
      setDigitos(VAZIO);
      focarNoInicio.current = true;
    } finally {
      setEnviando(false);
    }
  };

  /** Coloca os números a partir de uma posição (serve para digitar, colar e autopreencher). */
  const preencher = (inicio, texto) => {
    const numeros = texto.replace(/\D/g, '').slice(0, 4 - inicio).split('');
    if (numeros.length === 0) return;
    const nova = [...digitos];
    numeros.forEach((n, i) => {
      nova[inicio + i] = n;
    });
    setDigitos(nova);
    if (erro) setErro('');
    const proximo = inicio + numeros.length;
    if (proximo <= 3) focar(proximo);
    else campos.current[3]?.blur();
    if (nova.every(Boolean)) confirmar(nova);
  };

  const aoDigitar = (indice, valor) => {
    if (valor === '') {
      const nova = [...digitos];
      nova[indice] = '';
      setDigitos(nova);
      return;
    }
    // Quem digita por cima de um número já preenchido fica com o último que digitou
    const texto = valor.length > 1 && digitos[indice] && valor.length === 2 ? valor.replace(digitos[indice], '') : valor;
    preencher(indice, texto);
  };

  const aoTeclar = (indice, e) => {
    if (e.key === 'Backspace' && !digitos[indice] && indice > 0) {
      e.preventDefault();
      const nova = [...digitos];
      nova[indice - 1] = '';
      setDigitos(nova);
      focar(indice - 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      focar(indice - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      focar(indice + 1);
    }
  };

  const aoColar = (indice, e) => {
    e.preventDefault();
    preencher(indice, e.clipboardData.getData('text'));
  };

  const reenviar = async () => {
    if (espera > 0 || reenviando) return;
    setReenviando(true);
    setErro('');
    setAviso('');
    try {
      const resposta = await onReenviar();
      setDigitos(VAZIO);
      setAviso('Enviamos um código novo. O anterior não vale mais.');
      setEspera(resposta?.reenvioEmSegundos ?? 60);
      focar(0);
    } catch (err) {
      setErro(err.message || 'Não deu para reenviar o código agora.');
      // 429: o servidor ainda não liberou; espera mais um pouco antes de tentar de novo
      if (err.status === 429) setEspera(30);
    } finally {
      setReenviando(false);
    }
  };

  return (
    <>
      <Titulo className={styles.titulo}>{titulo}</Titulo>
      <p className={styles.subtitulo}>
        {descricao} <strong className={styles.emailDestaque}>{email}</strong>
      </p>

      <form
        className={styles.form}
        onSubmit={(e) => {
          e.preventDefault();
          confirmar();
        }}
        noValidate
      >
        {erro && (
          <div className={styles.alerta} role="alert">
            {erro}
          </div>
        )}
        {aviso && !erro && (
          <div className={styles.sucesso} role="status">
            {aviso}
          </div>
        )}

        <fieldset className={styles.codigo} disabled={enviando}>
          <legend className={styles.somenteLeitor}>Código de 4 números</legend>
          {digitos.map((digito, indice) => (
            <input
              key={indice}
              ref={(el) => {
                campos.current[indice] = el;
              }}
              className={`${styles.digito} ${erro ? styles.digitoErro : ''}`}
              value={digito}
              onChange={(e) => aoDigitar(indice, e.target.value)}
              onKeyDown={(e) => aoTeclar(indice, e)}
              onPaste={(e) => aoColar(indice, e)}
              onFocus={(e) => e.target.select()}
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={indice === 0 ? 4 : 2}
              autoComplete={indice === 0 ? 'one-time-code' : 'off'}
              aria-label={`Número ${indice + 1} de 4`}
              aria-invalid={Boolean(erro)}
              autoFocus={indice === 0}
            />
          ))}
        </fieldset>

        <p className={styles.ajuda}>O código vale por 10 minutos. Não compartilhe com ninguém.</p>

        <button type="submit" className={`btn btn-primary ${styles.botaoLargo}`} disabled={enviando}>
          {enviando ? 'Confirmando...' : rotuloBotao}
        </button>
      </form>

      <p className={styles.rodape}>
        Não chegou? Olhe o spam ou{' '}
        {espera > 0 ? (
          <span aria-live="polite">peça outro em {formatarTempo(espera)}</span>
        ) : (
          <button type="button" className={styles.linkVerde} onClick={reenviar} disabled={reenviando}>
            {reenviando ? 'reenviando...' : 'reenvie o código'}
          </button>
        )}
        .
      </p>
      {onVoltar && (
        <p className={styles.rodapeCurto}>
          <button type="button" className={styles.linkVerde} onClick={onVoltar}>
            {rotuloVoltar}
          </button>
        </p>
      )}
    </>
  );
}
