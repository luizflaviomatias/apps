import { SITUACAO } from '../dominio/contasAPagar.js';
import { PERIODO } from '../dominio/orcamento.js';
import { cabecalhoDePeriodo, ouvirTrocaDePeriodo } from './cabecalhoDePeriodo.js';
import { escaparHtml } from './formatacao.js';

const TITULO_DA_QUINZENA = { [PERIODO.PRIMEIRA]: 'mes.quinzena.primeira', [PERIODO.SEGUNDA]: 'mes.quinzena.segunda' };
const TEXTOS_DO_MES = { nenhuma: 'contas.nenhumaNoMes', tudoPago: 'contas.tudoPago', nenhumaComValor: 'contas.nenhumaComValor' };
const TEXTOS_DA_QUINZENA = { nenhuma: 'contas.nenhumaNaQuinzena', tudoPago: 'contas.tudoPagoNaQuinzena', nenhumaComValor: 'contas.nenhumaNaQuinzena' };

/**
 * Aba "A pagar": quanto falta pagar no mês e as contas por situação, marcáveis como pagas.
 * No modo quinzenal, a 1ª e a 2ª quinzena ficam em abas, cada uma com o seu resumo, e o total do mês aparece embaixo dele.
 * No mês de hoje, as contas não pagas de meses anteriores aparecem num grupo próprio, no topo;
 * marcar uma delas avisa `aoMarcarPagamentoEm({ ano, mes }, id, pago)`, porque ela é de outro mês.
 */
export function criarPainelContasAPagar(container, { local, aoTrocarMes, aoTrocarPeriodo, aoMarcarPagamento, aoMarcarPagamentoEm }) {
  ouvirTrocaDePeriodo(container, aoTrocarMes);
  container.addEventListener('click', (evento) => {
    const aba = evento.target.closest('button[data-periodo]');
    if (aba) aoTrocarPeriodo(aba.dataset.periodo);
  });
  container.addEventListener('change', (evento) => {
    const caixa = evento.target;
    if (!caixa.matches('.campo-pago')) return;
    const linha = caixa.closest('[data-id]');
    if (linha.dataset.ano === undefined) return aoMarcarPagamento(linha.dataset.id, caixa.checked);
    aoMarcarPagamentoEm({ ano: Number(linha.dataset.ano), mes: Number(linha.dataset.mes) }, linha.dataset.id, caixa.checked);
  });

  /**
   * @param {{ ano: number, mes: number, resumo: object, periodos?: Array<{ periodo: string, resumo: object }>, periodoAtivo?: string,
   *           atrasadasAnteriores?: { contas: object[], totalCentavos: number } }} dados
   * `resumo` é o do mês inteiro; `periodos`, o de cada parte do mês mostrada (uma só no modo mensal).
   */
  function renderizar({ ano, mes, resumo, periodos = [], periodoAtivo, atrasadasAnteriores = { contas: [], totalCentavos: 0 } }) {
    const { t } = local;
    const temQuinzenas = periodos.length > 1;
    const aberto = temQuinzenas ? (periodos.find(({ periodo }) => periodo === periodoAtivo) ?? periodos[0]) : { resumo };
    const textos = temQuinzenas ? TEXTOS_DA_QUINZENA : TEXTOS_DO_MES;
    container.innerHTML = `
      ${cabecalhoDePeriodo({
        titulo: local.mesEAno({ ano, mes }), rotuloAnterior: t('periodo.mesAnterior'), rotuloSeguinte: t('periodo.mesSeguinte'),
      })}
      ${temQuinzenas ? abasDasQuinzenas(periodos, aberto.periodo, local) : ''}
      ${cartaoDoResumo(aberto.resumo, textos, temQuinzenas ? resumo : undefined, local)}
      ${grupoDeMesesAnteriores(atrasadasAnteriores, local)}
      ${aberto.resumo.grupos.length === 0
        ? `<p class="cartao lista-vazia">${t(textos.nenhumaComValor)}</p>`
        : aberto.resumo.grupos.map((grupo) => grupoDeContas(grupo, local)).join('')}`;
  }

  return { renderizar };
}

function abasDasQuinzenas(periodos, periodoAberto, { t, formatarMoeda }) {
  return `
    <div class="abas-quinzena" role="tablist" aria-label="${t('mes.quinzenas')}">
      ${periodos.map(({ periodo, resumo }) => `
        <button type="button" class="aba-quinzena" role="tab" aria-selected="${periodo === periodoAberto}" data-periodo="${periodo}">
          <span class="aba-quinzena__titulo">${t(TITULO_DA_QUINZENA[periodo])}</span>
          <span class="aba-quinzena__saldo">${t('contas.faltaPagar')} <strong>${formatarMoeda(resumo.totalEmAberto)}</strong></span>
        </button>`).join('')}
    </div>`;
}

/** `doMes` só vem no modo quinzenal: o total do mês inteiro, embaixo do resumo da quinzena aberta. */
function cartaoDoResumo({ quantidadeEmAberto, totalEmAberto, totalPago, totalDoMes }, textos, doMes, { t, formatarMoeda }) {
  const percentualPago = totalDoMes === 0 ? 0 : Math.round((totalPago / totalDoMes) * 100);
  return `
    <section class="resumo-contas" aria-label="${t('contas.resumo')}">
      <span class="resumo-contas__rotulo">${t('contas.faltaPagar')}</span>
      <strong class="resumo-contas__valor">${formatarMoeda(totalEmAberto)}</strong>
      <span class="resumo-contas__detalhe">${descreverContasEmAberto(quantidadeEmAberto, totalDoMes, textos, t)}</span>
      <div class="barra-progresso" role="progressbar" aria-label="${t('contas.partePaga')}"
           aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percentualPago}">
        <span style="width: ${percentualPago}%"></span>
      </div>
      <span class="resumo-contas__detalhe">${t('contas.pagoDe', { pago: formatarMoeda(totalPago), total: formatarMoeda(totalDoMes) })}</span>
      ${doMes ? `<span class="resumo-contas__detalhe resumo-contas__mes">${t('contas.noMes', {
        falta: formatarMoeda(doMes.totalEmAberto), pago: formatarMoeda(doMes.totalPago), total: formatarMoeda(doMes.totalDoMes),
      })}</span>` : ''}
    </section>`;
}

function descreverContasEmAberto(quantidade, total, textos, t) {
  if (total === 0) return t(textos.nenhuma);
  return quantidade === 0 ? t(textos.tudoPago) : t('contas.emAberto', { n: quantidade });
}

function grupoDeContas({ situacao, contas }, local) {
  return `
    <section class="cartao grupo-contas grupo-contas--${situacao}">
      <h3>${local.t(`contas.grupo.${situacao}`)} <span class="grupo-contas__quantidade">${contas.length}</span></h3>
      <ul class="lista-contas">${contas.map((conta) => linhaDaConta(conta, local)).join('')}</ul>
    </section>`;
}

function grupoDeMesesAnteriores({ contas, totalCentavos }, local) {
  if (contas.length === 0) return '';
  const { t, formatarMoeda } = local;
  return `
    <section class="cartao grupo-contas grupo-contas--atrasada grupo-contas--anteriores">
      <h3>${t('contas.grupo.anteriores')} <span class="grupo-contas__quantidade">${contas.length}</span></h3>
      <p class="grupo-contas__explicacao">${t('contas.anteriores.explicacao', { valor: formatarMoeda(totalCentavos) })}</p>
      <ul class="lista-contas">${contas.map((conta) => linhaDaConta(conta, local, { ano: conta.ano, mes: conta.mes })).join('')}</ul>
    </section>`;
}

function linhaDaConta({ id, descricao, valorCentavos, dia, situacao }, local, deOutroMes) {
  const { t, formatarMoeda } = local;
  const nome = escaparHtml(descricao);
  const paga = situacao === SITUACAO.PAGA;
  const doMes = deOutroMes ? ` data-ano="${deOutroMes.ano}" data-mes="${deOutroMes.mes}"` : '';
  const vencimento = deOutroMes
    ? t('contas.vencimento.anterior', { dia, mes: local.mesEAno(deOutroMes) })
    : t(`contas.vencimento.${situacao}`, { dia });
  return `
    <li class="conta ${paga ? 'conta--paga' : ''}" data-id="${escaparHtml(id)}"${doMes}>
      <input type="checkbox" class="campo-pago" aria-label="${t('lancamento.pago', { descricao: nome })}" ${paga ? 'checked' : ''}>
      <span class="conta__texto">
        <span class="conta__descricao">${nome}</span>
        <span class="conta__vencimento">${vencimento}</span>
      </span>
      <strong class="conta__valor">${formatarMoeda(valorCentavos)}</strong>
    </li>`;
}
