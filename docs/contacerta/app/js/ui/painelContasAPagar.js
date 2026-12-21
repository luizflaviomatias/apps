import { SITUACAO } from '../dominio/contasAPagar.js';
import { cabecalhoDePeriodo, ouvirTrocaDePeriodo } from './cabecalhoDePeriodo.js';
import { escaparHtml } from './formatacao.js';

/**
 * Aba "A pagar": quanto falta pagar no mês e as contas por situação, marcáveis como pagas.
 * No mês de hoje, as contas não pagas de meses anteriores aparecem num grupo próprio, no topo;
 * marcar uma delas avisa `aoMarcarPagamentoEm({ ano, mes }, id, pago)`, porque ela é de outro mês.
 */
export function criarPainelContasAPagar(container, { local, aoTrocarMes, aoMarcarPagamento, aoMarcarPagamentoEm }) {
  ouvirTrocaDePeriodo(container, aoTrocarMes);
  container.addEventListener('change', (evento) => {
    const caixa = evento.target;
    if (!caixa.matches('.campo-pago')) return;
    const linha = caixa.closest('[data-id]');
    if (linha.dataset.ano === undefined) return aoMarcarPagamento(linha.dataset.id, caixa.checked);
    aoMarcarPagamentoEm({ ano: Number(linha.dataset.ano), mes: Number(linha.dataset.mes) }, linha.dataset.id, caixa.checked);
  });

  /** @param {{ ano: number, mes: number, resumo: object, atrasadasAnteriores?: { contas: object[], totalCentavos: number } }} dados */
  function renderizar({ ano, mes, resumo, atrasadasAnteriores = { contas: [], totalCentavos: 0 } }) {
    const { t } = local;
    container.innerHTML = `
      ${cabecalhoDePeriodo({
        titulo: local.mesEAno({ ano, mes }), rotuloAnterior: t('periodo.mesAnterior'), rotuloSeguinte: t('periodo.mesSeguinte'),
      })}
      ${resumoDoMes(resumo, local)}
      ${grupoDeMesesAnteriores(atrasadasAnteriores, local)}
      ${resumo.grupos.length === 0
        ? `<p class="cartao lista-vazia">${t('contas.nenhumaComValor')}</p>`
        : resumo.grupos.map((grupo) => grupoDeContas(grupo, local)).join('')}`;
  }

  return { renderizar };
}

function resumoDoMes({ quantidadeEmAberto, totalEmAberto, totalPago, totalDoMes }, { t, formatarMoeda }) {
  const percentualPago = totalDoMes === 0 ? 0 : Math.round((totalPago / totalDoMes) * 100);
  return `
    <section class="resumo-contas" aria-label="${t('contas.resumo')}">
      <span class="resumo-contas__rotulo">${t('contas.faltaPagar')}</span>
      <strong class="resumo-contas__valor">${formatarMoeda(totalEmAberto)}</strong>
      <span class="resumo-contas__detalhe">${descreverContasEmAberto(quantidadeEmAberto, totalDoMes, t)}</span>
      <div class="barra-progresso" role="progressbar" aria-label="${t('contas.partePaga')}"
           aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percentualPago}">
        <span style="width: ${percentualPago}%"></span>
      </div>
      <span class="resumo-contas__detalhe">${t('contas.pagoDe', { pago: formatarMoeda(totalPago), total: formatarMoeda(totalDoMes) })}</span>
    </section>`;
}

function descreverContasEmAberto(quantidade, totalDoMes, t) {
  if (totalDoMes === 0) return t('contas.nenhumaNoMes');
  return quantidade === 0 ? t('contas.tudoPago') : t('contas.emAberto', { n: quantidade });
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
