import { PERIODO, totalizar } from '../dominio/orcamento.js';

const TEXTOS_DO_PERIODO = {
  [PERIODO.MES_INTEIRO]: { nome: 'mes.resumo', saldo: 'mes.saldoDoMes' },
  [PERIODO.PRIMEIRA]: { nome: 'mes.quinzena.primeira', saldo: 'mes.saldoDaPrimeira' },
  [PERIODO.SEGUNDA]: { nome: 'mes.quinzena.segunda', saldo: 'mes.saldoDaSegunda' },
};

/**
 * Cartão no alto da tela do mês: primeiro o saldo, depois o que entrou, foi gasto e foi guardado.
 * Só conta o período aberto (o mês ou a quinzena): nada vem dos períodos anteriores.
 */
export function criarResumoDoMes(container, { local }) {
  /** @param {{ periodo?: string, lancamentos: object[] }} dados os lançamentos do período */
  function renderizar({ periodo = PERIODO.MES_INTEIRO, lancamentos }) {
    const { t } = local;
    const textos = TEXTOS_DO_PERIODO[periodo];
    container.innerHTML = `
      <section class="resumo-mes resumo-mes--do-topo" aria-label="${t(textos.nome)}">
        ${total(t(textos.saldo), 'saldo', 'total--principal')}
        <div class="resumo-mes__linha">
          ${total(t('mes.recebido'), 'recebido')}
          ${total(t('mes.gasto'), 'gasto')}
          ${total(t('mes.guardado'), 'guardado')}
        </div>
      </section>`;
    atualizar(lancamentos);
  }

  /** Durante a digitação de um valor, só os números mudam. */
  function atualizar(lancamentos) {
    const totais = totalizar(lancamentos);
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
