/**
 * Janela "Ler cupom": escanear o QR Code (só no app com o leitor do Google), tirar foto ou escolher uma foto.
 * `perguntar({ podeEscanear })` devolve uma Promise com 'escanear', 'tirarFoto', 'escolherFoto' ou `undefined`.
 */
export function criarDialogoOrigemDoCupom(dialogo) {
  const formulario = dialogo.querySelector('form');
  const botaoDeEscanear = dialogo.querySelector('button[value="escanear"]');
  let resolverAberta = () => {};

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const escolha = evento.submitter?.value;
    dialogo.close();
    resolverAberta(escolha === 'cancelar' ? undefined : escolha);
  });
  dialogo.addEventListener('cancel', () => resolverAberta(undefined));

  function perguntar({ podeEscanear }) {
    botaoDeEscanear.hidden = !podeEscanear;
    dialogo.showModal();
    return new Promise((resolver) => { resolverAberta = resolver; });
  }

  return { perguntar };
}
