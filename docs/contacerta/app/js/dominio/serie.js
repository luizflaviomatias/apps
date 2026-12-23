// Série: a mesma conta em vários meses (conta fixa que se repete ou compra parcelada). Funções puras.
import { TIPO, criarLancamento, limitarDiaAoMes } from './orcamento.js';

const NUMERO_DA_PARCELA = /\s*\(\d+\/\d+\)$/;

export function ehDeSerie({ recorrencia, parcela }) {
  return recorrencia !== undefined || parcela !== undefined;
}

function ehDaMesmaSerie(um, outro) {
  return (um.recorrencia !== undefined && um.recorrencia === outro.recorrencia)
    || (um.parcela !== undefined && um.parcela.grupo === outro.parcela?.grupo);
}

/** O que já foi pago é história: mudar ou excluir "este e os próximos" não mexe nele. */
function acompanhaASerie(lancamento, modelo) {
  const jaFoiPago = lancamento.tipo === TIPO.DESPESA && lancamento.pago;
  return !jaFoiPago && ehDaMesmaSerie(lancamento, modelo);
}

/**
 * O mês com as `alteracoes` feitas em `modelo` aplicadas aos lançamentos da mesma série; os outros voltam intactos.
 * O dia é ajustado ao mês (31 vira 28 em fevereiro), e cada parcela mantém o seu número: "TV (3/10)".
 */
export function alterarSerieNoMes(lancamentos, modelo, alteracoes, { ano, mes }) {
  return lancamentos.map((lancamento) => (acompanhaASerie(lancamento, modelo)
    ? criarLancamento({ ...lancamento, ...ajustarAoMes(alteracoes, lancamento, { ano, mes }) }) : lancamento));
}

function ajustarAoMes(alteracoes, { parcela }, { ano, mes }) {
  const { dia, descricao } = alteracoes;
  return {
    ...alteracoes,
    ...(dia === undefined ? {} : { dia: limitarDiaAoMes(dia, ano, mes) }),
    ...(descricao === undefined || !parcela ? {}
      : { descricao: `${descricao.replace(NUMERO_DA_PARCELA, '')} (${parcela.numero}/${parcela.total})` }),
  };
}

export function removerSerieDoMes(lancamentos, modelo) {
  return lancamentos.filter((lancamento) => !acompanhaASerie(lancamento, modelo));
}
