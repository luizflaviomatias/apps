// Relatório "contas a pagar": os gastos de um mês, com a situação de cada um em relação a hoje.
import { TIPO, TIPO_DE_PLANO, ehMesPosterior } from './orcamento.js';

export const SITUACAO = Object.freeze({
  ATRASADA: 'atrasada',
  VENCE_HOJE: 'vence-hoje',
  A_VENCER: 'a-vencer',
  PAGA: 'paga',
});

const ORDEM_DAS_SITUACOES = [SITUACAO.ATRASADA, SITUACAO.VENCE_HOJE, SITUACAO.A_VENCER, SITUACAO.PAGA];

/**
 * @param {{ pago: boolean, dia: number }} conta
 * @param {{ ano: number, mes: number }} mesDaConta
 * @param {{ ano: number, mes: number, dia: number }} hoje
 */
export function situacaoDaConta(conta, mesDaConta, hoje) {
  if (conta.pago) return SITUACAO.PAGA;
  if (ehMesPosterior(mesDaConta, hoje)) return SITUACAO.A_VENCER;
  if (ehMesPosterior(hoje, mesDaConta)) return SITUACAO.ATRASADA;
  if (conta.dia < hoje.dia) return SITUACAO.ATRASADA;
  return conta.dia === hoje.dia ? SITUACAO.VENCE_HOJE : SITUACAO.A_VENCER;
}

/**
 * Gastos do mês agrupados por situação (cada grupo ordenado por dia) e os totais pago / em aberto.
 * Recebimentos não entram (não são contas), nem gastos ainda sem valor (não há o que pagar).
 */
export function resumirContasAPagar(lancamentos, mesDaConta, hoje) {
  const contas = lancamentos
    .filter(ehContaComValor)
    .map((conta) => ({ ...conta, situacao: situacaoDaConta(conta, mesDaConta, hoje) }))
    .sort((a, b) => a.dia - b.dia);
  const emAberto = contas.filter((conta) => conta.situacao !== SITUACAO.PAGA);
  const pagas = contas.filter((conta) => conta.situacao === SITUACAO.PAGA);

  return {
    grupos: ORDEM_DAS_SITUACOES
      .map((situacao) => ({ situacao, contas: contas.filter((conta) => conta.situacao === situacao) }))
      .filter((grupo) => grupo.contas.length > 0),
    quantidadeEmAberto: emAberto.length,
    totalEmAberto: somarValores(emAberto),
    totalPago: somarValores(pagas),
    totalDoMes: somarValores(contas),
  };
}

function ehContaComValor(lancamento) {
  return lancamento.tipo === TIPO.DESPESA && lancamento.valorCentavos > 0;
}

function ehDinheiroAGuardar({ plano }) {
  return plano?.tipo === TIPO_DE_PLANO.OBJETIVO || plano?.tipo === TIPO_DE_PLANO.RESERVA;
}

function somarValores(contas) {
  return contas.reduce((soma, conta) => soma + conta.valorCentavos, 0);
}

/**
 * Gastos com valor, ainda não pagos, que vencem num dia do mês — o que entra no aviso "hoje vence".
 * @returns {{ contas: object[], totalCentavos: number }}
 */
export function vencimentosDoDia(lancamentosDoMes, dia) {
  const contas = lancamentosDoMes.filter((lancamento) => ehContaComValor(lancamento) && !lancamento.pago && lancamento.dia === dia);
  return { contas, totalCentavos: somarValores(contas) };
}

/**
 * Contas não pagas de meses anteriores, para aparecerem no mês de hoje e no aviso.
 * Só entram os meses em que a pessoa já marcou alguma conta como paga: quem não usa a marca de pago
 * não recebe uma lista de "atrasadas" que nunca foram atrasadas de verdade.
 * O que não foi guardado para um objetivo ou para a reserva não vira atraso: volta para os próximos meses.
 * @param {Array<{ ano: number, mes: number, lancamentos: object[] }>} mesesAnteriores do mais antigo ao mais recente
 * @returns {{ contas: Array<object & { ano: number, mes: number }>, totalCentavos: number }}
 */
export function contasAtrasadasDeMesesAnteriores(mesesAnteriores) {
  const contas = mesesAnteriores
    .filter(({ lancamentos }) => lancamentos.some((lancamento) => ehContaComValor(lancamento) && lancamento.pago))
    .flatMap(({ ano, mes, lancamentos }) => lancamentos
      .filter((lancamento) => ehContaComValor(lancamento) && !lancamento.pago && !ehDinheiroAGuardar(lancamento))
      .sort((a, b) => a.dia - b.dia)
      .map((conta) => ({ ...conta, ano, mes, situacao: SITUACAO.ATRASADA })));
  return { contas, totalCentavos: somarValores(contas) };
}

/**
 * Tudo o que está atrasado hoje, para o aviso da tela do mês: as contas de meses anteriores (com a regra acima)
 * e as do mês de hoje com dia já passado, contadas só se a pessoa usa a marca de pago neste mês.
 */
export function contasAtrasadasAteHoje(mesesAnteriores, lancamentosDoMesDeHoje, hoje) {
  const anteriores = contasAtrasadasDeMesesAnteriores(mesesAnteriores);
  const usaAMarca = lancamentosDoMesDeHoje.some((lancamento) => ehContaComValor(lancamento) && lancamento.pago);
  const doMes = usaAMarca
    ? lancamentosDoMesDeHoje.filter((lancamento) => ehContaComValor(lancamento) && !lancamento.pago && lancamento.dia < hoje.dia)
    : [];
  const contas = [...anteriores.contas, ...doMes];
  return { contas, totalCentavos: somarValores(contas) };
}
