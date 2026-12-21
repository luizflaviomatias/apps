// Cartão da regra 50/30/20: quanto da renda foi para cada grupo, ao lado da referência. Usado no Gráfico e no Resumo do ano.

/**
 * @param {ReturnType<import('../dominio/planejamento.js').compararCom503020>} comparacao
 */
export function cartaoDaRegra503020(comparacao, local) {
  const { t, formatarMoeda } = local;
  if (comparacao.baseCentavos === 0) return '';
  return `
    <section class="cartao regra-503020">
      <h3>${t('regra.titulo')}</h3>
      <p class="regra-503020__explicacao">${t(comparacao.semRenda ? 'regra.semRenda' : 'regra.explicacao')}</p>
      <ul class="regra-503020__lista">
        ${comparacao.grupos.map(({ grupo, totalCentavos, percentualDaRenda, referencia, avaliacao }) => `
        <li class="regra-503020__grupo grupo-grafico--${grupo}">
          <span class="regra-503020__nome"><span class="grupo-grafico__cor" aria-hidden="true"></span>${t(`grupo.${grupo}`)}</span>
          <span class="regra-503020__valores">
            <strong>${percentualDaRenda}%</strong>
            <small>${t('regra.referencia', { n: referencia })} · ${formatarMoeda(totalCentavos)}</small>
          </span>
          <span class="regra-503020__barra" aria-hidden="true">
            <span style="width: ${Math.min(100, percentualDaRenda)}%"></span>
            <i style="left: ${referencia}%"></i>
          </span>
          <span class="regra-503020__avaliacao regra-503020__avaliacao--${avaliacao}">${t(`regra.${grupo}.${avaliacao}`)}</span>
        </li>`).join('')}
      </ul>
      ${comparacao.semCategoriaCentavos === 0 ? '' : `
      <p class="regra-503020__explicacao">${t('regra.semCategoria', { n: comparacao.semCategoriaPercentual, valor: formatarMoeda(comparacao.semCategoriaCentavos) })}</p>`}
    </section>`;
}
