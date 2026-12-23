/** Linha da tela do mês durante o teste grátis: quantos dias faltam e o caminho para assinar. */
export function criarFaixaDoTeste(elemento, { local, aoAssinar }) {
  elemento.addEventListener('click', (evento) => {
    if (evento.target.closest('[data-acao="assinar"]')) aoAssinar();
  });

  /** @param {number | undefined} diasDeTeste sem valor fora do teste */
  function renderizar(diasDeTeste) {
    elemento.hidden = diasDeTeste === undefined;
    if (diasDeTeste === undefined) return;
    elemento.innerHTML = `
      <span>${local.t('teste.faltam', { n: diasDeTeste })}</span>
      <button type="button" class="faixa-teste__assinar" data-acao="assinar">${local.t('assinatura.assinar')}</button>`;
  }

  return { renderizar };
}
