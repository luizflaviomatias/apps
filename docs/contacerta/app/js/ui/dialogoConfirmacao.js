/**
 * Pergunta de sim ou não (ou recado com um botão só) no visual e no idioma do app (no lugar de `window.confirm`, que usa o idioma do aparelho).
 * `perguntar` devolve uma Promise com `true` se a pessoa confirmar; `escolher`, com qual das duas respostas ela tocou.
 */
export function criarDialogoConfirmacao(dialogo, { local }) {
  const formulario = dialogo.querySelector('form');
  const mensagem = dialogo.querySelector('[data-campo="mensagem"]');
  const botaoDeConfirmar = dialogo.querySelector('button[value="confirmar"]');
  const botaoAlternativo = dialogo.querySelector('button[value="alternativa"]');
  const botaoDeCancelar = dialogo.querySelector('button[value="cancelar"]');
  let resolverAberta = () => {};

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    responder(evento.submitter?.value);
  });
  dialogo.addEventListener('cancel', () => resolverAberta(undefined));

  function responder(botao) {
    dialogo.close();
    resolverAberta(botao);
  }

  function abrir({ texto, rotuloDeConfirmar, rotuloAlternativo, comCancelar }) {
    mensagem.textContent = texto;
    botaoDeConfirmar.textContent = rotuloDeConfirmar;
    botaoAlternativo.textContent = rotuloAlternativo ?? '';
    botaoAlternativo.hidden = rotuloAlternativo === undefined;
    botaoDeCancelar.textContent = local.t('dialogo.cancelar');
    botaoDeCancelar.hidden = !comCancelar;
    dialogo.showModal();
    return new Promise((resolver) => { resolverAberta = resolver; });
  }

  /** @param {{ texto: string, rotuloDeConfirmar: string }} pergunta */
  const perguntar = ({ texto, rotuloDeConfirmar }) => abrir({ texto, rotuloDeConfirmar, comCancelar: true }).then((botao) => botao === 'confirmar');

  /**
   * @param {{ texto: string, rotuloDeConfirmar: string, rotuloAlternativo: string }} pergunta
   * @returns {Promise<'confirmar' | 'alternativa' | undefined>} `undefined` se a pessoa cancelar
   */
  const escolher = (pergunta) => abrir({ ...pergunta, comCancelar: true })
    .then((botao) => (botao === 'cancelar' ? undefined : botao));

  /** Recado com um botão só ("Entendi"); a Promise resolve quando a pessoa fecha. */
  const informar = ({ texto, rotuloDeOk }) => abrir({ texto, rotuloDeConfirmar: rotuloDeOk, comCancelar: false }).then(() => undefined);

  return { perguntar, escolher, informar };
}
