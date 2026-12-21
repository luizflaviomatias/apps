/**
 * Pergunta de sim ou não (ou recado com um botão só) no visual e no idioma do app (no lugar de `window.confirm`, que usa o idioma do aparelho).
 * `perguntar` devolve uma Promise com `true` se a pessoa confirmar.
 */
export function criarDialogoConfirmacao(dialogo, { local }) {
  const formulario = dialogo.querySelector('form');
  const mensagem = dialogo.querySelector('[data-campo="mensagem"]');
  const botaoDeConfirmar = dialogo.querySelector('button[value="confirmar"]');
  const botaoDeCancelar = dialogo.querySelector('button[value="cancelar"]');
  let resolverAberta = () => {};

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    responder(evento.submitter?.value === 'confirmar');
  });
  dialogo.addEventListener('cancel', () => resolverAberta(false));

  function responder(confirmou) {
    dialogo.close();
    resolverAberta(confirmou);
  }

  function abrir({ texto, rotuloDeConfirmar, comCancelar }) {
    mensagem.textContent = texto;
    botaoDeConfirmar.textContent = rotuloDeConfirmar;
    botaoDeCancelar.textContent = local.t('dialogo.cancelar');
    botaoDeCancelar.hidden = !comCancelar;
    dialogo.showModal();
    return new Promise((resolver) => { resolverAberta = resolver; });
  }

  /** @param {{ texto: string, rotuloDeConfirmar: string }} pergunta */
  const perguntar = ({ texto, rotuloDeConfirmar }) => abrir({ texto, rotuloDeConfirmar, comCancelar: true });

  /** Recado com um botão só ("Entendi"); a Promise resolve quando a pessoa fecha. */
  const informar = ({ texto, rotuloDeOk }) => abrir({ texto, rotuloDeConfirmar: rotuloDeOk, comCancelar: false }).then(() => undefined);

  return { perguntar, informar };
}
