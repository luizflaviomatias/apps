// Quanto cada fonte de recebimento trouxe, pagou e ainda tem. Todo lançamento conta em uma fonte só,
// e por isso a soma das fontes é sempre o total geral.
import { fonteDoLancamento, fontesEmUso } from './fontes.js';
import { totalizar } from './orcamento.js';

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
