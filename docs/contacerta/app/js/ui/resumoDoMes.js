import { totalizar } from '../dominio/orcamento.js';

/**
 * Cartão no alto da tela do mês: primeiro o saldo, depois o que entrou, foi gasto e foi guardado.
 * Com sobra ou falta dos meses anteriores do ano, mostra também o saldo acumulado.
 */
export function criarResumoDoMes(container, { local }) {
  let sobraDosMesesAnteriores = 0;

  /** @param {{ lancamentos: object[], sobraAnterior?: number }} dados do mês inteiro, mesmo no modo quinzenal */
  function renderizar({ lancamentos, sobraAnterior = 0 }) {
    const { t } = local;
    sobraDosMesesAnteriores = sobraAnterior;
    container.innerHTML = `
      <section class="resumo-mes resumo-mes--do-topo" aria-label="${t('mes.resumo')}">
        ${total(t('mes.saldoDoMes'), 'saldo', 'total--principal')}
        <div class="resumo-mes__linha">
          ${total(t('mes.recebido'), 'recebido')}
          ${total(t('mes.gasto'), 'gasto')}
          ${total(t('mes.guardado'), 'guardado')}
        </div>
        ${sobraAnterior === 0 ? '' : `
        <div class="resumo-mes__linha resumo-mes__linha--acumulado">
          ${total(t(sobraAnterior > 0 ? 'mes.sobraAnterior' : 'mes.faltaAnterior'), 'anterior')}
          ${total(t('mes.saldoAcumulado'), 'acumulado')}
        </div>`}
      </section>`;
    atualizar(lancamentos);
  }

  /** Durante a digitação de um valor, só os números mudam. */
  function atualizar(lancamentos) {
    const { recebido, gasto, guardado, saldo } = totalizar(lancamentos);
    const totais = { recebido, gasto, guardado, saldo, anterior: sobraDosMesesAnteriores, acumulado: sobraDosMesesAnteriores + saldo };
    for (const elemento of container.querySelectorAll('[data-total]')) {
      const centavos = totais[elemento.dataset.total.replace('mes-', '')];
      elemento.textContent = local.formatarMoeda(centavos);
      elemento.classList.toggle('valor--negativo', centavos < 0);
    }
  }

  return { renderizar, atualizar };
}

function total(rotulo, nome, classe = '') {
  return `<div class="total ${classe}"><span class="total__rotulo">${rotulo}</span>
          <strong class="total__valor" data-total="mes-${nome}"></strong></div>`;
}
