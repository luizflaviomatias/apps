import { MESES_NO_ANO } from '../dominio/orcamento.js';
import { nomeNoAno } from './abasDasQuinzenas.js';
import { cabecalhoDePeriodo, ouvirTrocaDePeriodo } from './cabecalhoDePeriodo.js';
import { escaparHtml } from './formatacao.js';
import { cartoesDosGrupos } from './gastosPorGrupo.js';
import { cartaoDaRegra503020 } from './regra503020.js';
import { cartaoDoSaldoPorFonte, saldoPorFonteEstaAberto } from './saldoPorFonte.js';

/**
 * Aba anual em "big numbers", com os gastos do ano por grupo e categoria, por mês (ou quinzena) e por descrição.
 * Dinheiro guardado aparece à parte (não é gasto), e o que já saiu (marcado como pago) separado do previsto.
 */
export function criarPainelAnual(container, { local, aoTrocarAno }) {
  ouvirTrocaDePeriodo(container, aoTrocarAno);

  /** `periodos`: os 12 meses ou as 24 quinzenas, na ordem de `resumo.gastosPorPeriodo` */
  function renderizar({ ano, periodos, resumo, gastosPorCategoria, regra, saldosPorFonte = [] }) {
    const { t, formatarMoeda } = local;
    const ehQuinzenal = periodos.length > MESES_NO_ANO;
    const linhaDeResumo = (rotulo, centavos, percentual) => {
      const complemento = percentual === undefined ? '' : `<small>${percentual}%</small>`;
      return `<li><span>${escaparHtml(rotulo)}</span><span>${complemento} ${formatarMoeda(centavos)}</span></li>`;
    };
    container.innerHTML = `
      ${cabecalhoDePeriodo({
        titulo: t('anual.titulo', { ano }), rotuloAnterior: t('periodo.anoAnterior'), rotuloSeguinte: t('periodo.anoSeguinte'),
      })}
      <div class="big-numbers">
        ${numeroGrande(t('anual.gasto'), formatarMoeda(resumo.gasto), 'destaque')}
        ${numeroGrande(t('anual.recebido'), formatarMoeda(resumo.recebido))}
        ${numeroGrande(t('anual.guardado'), formatarMoeda(resumo.guardado), '', t('anual.daRenda', { n: resumo.percentualGuardado }))}
        ${numeroGrande(t('anual.saldo'), formatarMoeda(resumo.saldo), resumo.saldo < 0 ? 'negativo' : 'positivo')}
        ${numeroGrande(t('anual.jaSaiu'), formatarMoeda(resumo.jaSaiu), '', t('anual.jaSaiu.detalhe'))}
        ${numeroGrande(t('anual.previsto'), formatarMoeda(resumo.previsto), '', t('anual.previsto.detalhe'))}
        ${numeroGrande(t(ehQuinzenal ? 'anual.mediaPorQuinzena' : 'anual.media'), formatarMoeda(resumo.mediaDeGasto))}
        ${numeroGrande(t('anual.rendaComprometida'), `${resumo.percentualComprometido}%`)}
        ${numeroGrande(t('anual.maiorGasto'), formatarMoeda(resumo.maiorCategoria.totalCentavos), '', resumo.maiorCategoria.descricao)}
      </div>
      ${cartaoDoSaldoPorFonte(saldosPorFonte, local, { aberto: saldoPorFonteEstaAberto(container) })}
      ${regra ? cartaoDaRegra503020(regra, local) : ''}
      ${gastosPorCategoria.totalCentavos === 0 ? '' : `
      <h3 class="titulo-de-secao">${t('anual.gastosPorCategoria')}</h3>
      ${cartoesDosGrupos(gastosPorCategoria, local)}`}
      <section class="cartao">
        <h3>${t(ehQuinzenal ? 'anual.gastosPorQuinzena' : 'anual.gastosPorMes')}</h3>
        <ul class="lista-resumo">
          ${periodos.map(({ mes, periodo }, indice) => linhaDeResumo(nomeNoAno(periodo, local.nomeDoMes(mes), t), resumo.gastosPorPeriodo[indice])).join('')}
        </ul>
      </section>
      <section class="cartao">
        <h3>${t('anual.gastosPorDescricao')}</h3>
        <ul class="lista-resumo">
          ${resumo.gastosPorCategoria.length === 0 ? `<li class="lista-vazia">${t('anual.nenhumGasto')}</li>` : ''}
          ${resumo.gastosPorCategoria.map(({ descricao, totalCentavos }) =>
            linhaDeResumo(descricao, totalCentavos, percentualDe(totalCentavos, resumo.gasto))).join('')}
        </ul>
      </section>`;
  }

  return { renderizar };
}

/** O CSS usa a quantidade de caracteres para o valor caber numa linha só, qualquer que seja o tamanho dele. */
function numeroGrande(rotulo, valor, variante = '', detalhe = '') {
  return `
    <div class="numero-grande ${variante ? `numero-grande--${variante}` : ''}">
      <span class="numero-grande__rotulo">${rotulo}</span>
      <strong class="numero-grande__valor" style="--caracteres: ${valor.length}">${valor}</strong>
      ${detalhe ? `<span class="numero-grande__detalhe">${escaparHtml(detalhe)}</span>` : ''}
    </div>`;
}

function percentualDe(parte, todo) {
  return todo === 0 ? 0 : Math.round((parte / todo) * 100);
}
