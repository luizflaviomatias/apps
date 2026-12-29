import { PERIODO } from '../dominio/orcamento.js';

/** Nome de cada parte do mês, o mesmo em todas as telas. */
export const TITULO_DO_PERIODO = Object.freeze({
  [PERIODO.PRIMEIRA]: 'mes.quinzena.primeira',
  [PERIODO.SEGUNDA]: 'mes.quinzena.segunda',
  [PERIODO.MES_INTEIRO]: 'mes.mesInteiro',
});

/** Uma parte do ano pelo nome: "Janeiro" ou, no modo quinzenal, "Janeiro · 1ª quinz.". */
export function nomeNoAno(periodo, nomeDoMes, t) {
  return periodo === PERIODO.MES_INTEIRO ? nomeDoMes : t(`periodoNoAno.${periodo}`, { mes: nomeDoMes });
}

/**
 * As abas da 1ª e da 2ª quinzena; no modo mensal, em que o mês é um período só, não há abas.
 * @param {{ periodos: string[], aberto: string, detalheDe?: (periodo: string) => string }} dados
 *   `detalheDe` devolve o HTML da segunda linha de cada aba (o saldo, o que falta pagar)
 */
export function abasDasQuinzenas({ periodos, aberto, detalheDe }, t) {
  if (periodos.length < 2) return '';
  return `
    <div class="abas-quinzena" role="tablist" aria-label="${t('mes.quinzenas')}">
      ${periodos.map((periodo) => `
        <button type="button" class="aba-quinzena ${detalheDe ? '' : 'aba-quinzena--simples'}" role="tab" aria-selected="${periodo === aberto}"
                data-acao="trocar-periodo" data-periodo="${periodo}">
          <span class="aba-quinzena__titulo">${t(TITULO_DO_PERIODO[periodo])}</span>
          ${detalheDe ? `<span class="aba-quinzena__saldo">${detalheDe(periodo)}</span>` : ''}
        </button>`).join('')}
    </div>`;
}

/** Liga as abas a `aoTrocarQuinzena(periodo)`. */
export function ouvirTrocaDeQuinzena(container, aoTrocarQuinzena) {
  container.addEventListener('click', (evento) => {
    const aba = evento.target.closest('button[data-acao="trocar-periodo"]');
    if (aba) aoTrocarQuinzena(aba.dataset.periodo);
  });
}
