// Quanto cada fonte de recebimento trouxe, pagou e ainda tem. Todo lançamento conta em uma fonte só,
// e por isso a soma das fontes é sempre o total geral.
import { fonteDoLancamento, fontesEmUso } from './fontes.js';
import { TIPO, ehDinheiroGuardado, totalizar } from './orcamento.js';

/** @returns {Array<{ fonte: string, recebido: number, gasto: number, guardado: number, saldo: number }>} na ordem do cadastro */
export function totalizarPorFonte(lancamentos) {
  return fontesEmUso().map(({ id }) => ({
    fonte: id, ...totalizar(lancamentos.filter((lancamento) => fonteDoLancamento(lancamento) === id)),
  }));
}

/**
 * O que sobrou (ou faltou) em cada fonte nos meses do ano antes de `mes`.
 * @param {Array<Array>} lancamentosPorMes - 12 listas, de janeiro (0) a dezembro (11).
 * @returns {Record<string, number>} centavos por id de fonte
 */
export function sobraAnteriorPorFonte(lancamentosPorMes, mes) {
  return Object.fromEntries(totalizarPorFonte(lancamentosPorMes.slice(0, mes).flat()).map(({ fonte, saldo }) => [fonte, saldo]));
}

/**
 * O que está por trás do saldo de cada fonte: os totais e, somado por descrição do maior para o menor, o que entrou,
 * o que foi gasto e o que foi guardado.
 * @returns {Array<{ fonte: string, recebido: number, gasto: number, guardado: number, saldo: number,
 *   recebimentos: ItemSomado[], gastos: ItemSomado[], guardados: ItemSomado[] }>} na ordem do cadastro
 * @typedef {{ descricao: string, totalCentavos: number }} ItemSomado
 */
export function detalharPorFonte(lancamentos) {
  return totalizarPorFonte(lancamentos).map((totais) => {
    const daFonte = lancamentos.filter((lancamento) => fonteDoLancamento(lancamento) === totais.fonte);
    const despesas = daFonte.filter(({ tipo }) => tipo === TIPO.DESPESA);
    return {
      ...totais,
      recebimentos: somarPorDescricao(daFonte.filter(({ tipo }) => tipo === TIPO.RECEITA)),
      gastos: somarPorDescricao(despesas.filter((despesa) => !ehDinheiroGuardado(despesa))),
      guardados: somarPorDescricao(despesas.filter(ehDinheiroGuardado)),
    };
  });
}

/** Lançamento ainda sem valor não aparece. */
function somarPorDescricao(lancamentos) {
  const totais = new Map();
  for (const { descricao, valorCentavos } of lancamentos) {
    if (valorCentavos > 0) totais.set(descricao, (totais.get(descricao) ?? 0) + valorCentavos);
  }
  return [...totais].map(([descricao, totalCentavos]) => ({ descricao, totalCentavos })).sort((a, b) => b.totalCentavos - a.totalCentavos);
}
