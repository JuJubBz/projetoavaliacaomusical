/**
 * Prepara imagens antes do upload (LRH01: até 5 MB). Reduzir no navegador deixa o envio
 * rápido e economiza espaço no banco.
 */

function lerComoImagem(arquivo) {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    const falhou = () => reject(new Error('Não deu para ler a imagem.'));
    leitor.onerror = falhou;
    leitor.onload = () => {
      const img = new Image();
      img.onerror = falhou;
      img.onload = () => resolve(img);
      img.src = leitor.result;
    };
    leitor.readAsDataURL(arquivo);
  });
}

function desenhar(img, sx, sy, sl, sa, largura, altura) {
  const canvas = document.createElement('canvas');
  canvas.width = largura;
  canvas.height = altura;
  const ctx = canvas.getContext('2d');
  // Fundo branco: PNG transparente viraria preto no JPEG
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, largura, altura);
  ctx.drawImage(img, sx, sy, sl, sa, 0, 0, largura, altura);
  return canvas.toDataURL('image/jpeg', 0.85);
}

/** Foto de perfil: corta no centro (o avatar é redondo) e reduz para até 512 px. */
export async function reduzirFoto(arquivo, tamanho = 512) {
  const img = await lerComoImagem(arquivo);
  const lado = Math.min(img.width, img.height);
  const destino = Math.min(tamanho, lado);
  return desenhar(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, destino, destino);
}

/** Imagem da avaliação: mantém a proporção, com o lado maior em até 1600 px. */
export async function reduzirImagem(arquivo, ladoMaximo = 1600) {
  const img = await lerComoImagem(arquivo);
  const escala = Math.min(1, ladoMaximo / Math.max(img.width, img.height));
  const largura = Math.round(img.width * escala);
  const altura = Math.round(img.height * escala);
  return desenhar(img, 0, 0, img.width, img.height, largura, altura);
}

/** "data:image/jpeg;base64,..." → Blob, para mandar no FormData. */
export function dataUrlParaBlob(dataUrl) {
  const [cabecalho, base64] = dataUrl.split(',');
  const tipo = cabecalho.match(/data:(.*?);/)?.[1] || 'image/jpeg';
  const bytes = atob(base64);
  const lista = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i += 1) lista[i] = bytes.charCodeAt(i);
  return new Blob([lista], { type: tipo });
}
