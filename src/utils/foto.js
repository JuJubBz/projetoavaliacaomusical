/**
 * Reduz a foto de perfil para um quadrado de até 256 px em JPEG antes de salvar.
 * Assim a imagem cabe na coluna foto_url sem pesar nas listas de usuários (~20 a 40 KB).
 */
export function reduzirFoto(arquivo, tamanho = 256) {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onerror = () => reject(new Error('Não deu para ler a imagem.'));
    leitor.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Não deu para ler a imagem.'));
      img.onload = () => {
        // Corta no centro para ficar quadrada, como o avatar redondo mostra
        const lado = Math.min(img.width, img.height);
        const destino = Math.min(tamanho, lado);
        const canvas = document.createElement('canvas');
        canvas.width = destino;
        canvas.height = destino;
        canvas
          .getContext('2d')
          .drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, destino, destino);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = leitor.result;
    };
    leitor.readAsDataURL(arquivo);
  });
}
