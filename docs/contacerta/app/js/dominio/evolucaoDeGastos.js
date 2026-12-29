// Evolução dos gastos: o gasto de cada mês (ou quinzena) de um ano, comparado com o mês anterior e com outro ano.
// Quinzena compara com a mesma quinzena, porque as contas se repetem no mesmo dia do mês.
import { MESES_NO_ANO } from './orcamento.js';

/**
 * @param {{ gastosDoAno: number[], gastosDoAnoComparado?: number[], gastosDoDezembroAnterior?: number[] }} dados
 * `gastosDoAno` e `gastosDoAnoComparado`: totais em centavos, em ordem: 12 meses ou 24 quinzenas.
 * `gastosDoAnoComparado`: o ano escolhido para a comparação; ausente quando a pessoa não compara com nenhum.
 * `gastosDoDezembroAnterior`: dezembro do ano imediatamente anterior (o mês ou as duas quinzenas), com o qual janeiro
 * é comparado; ausente quando esse ano não tem lançamentos.
 * As comparações que não têm com o que comparar ficam `undefined`.
 */
export function resumirEvolucaoDosGastos({ gastosDoAno, gastosDoAnoComparado, gastosDoDezembroAnterior = [] }) {
  const periodosPorMes = gastosDoAno.length / MESES_NO_ANO;
  const periodos = gastosDoAno.map((gastoCentavos, indice) => {
    const gastoNoMesAnterior = indice < periodosPorMes ? gastosDoDezembroAnterior[indice] : gastosDoAno[indice - periodosPorMes];
    const gastoNoAnoComparado = gastosDoAnoComparado?.[indice];
    return {
      gastoCentavos,
      gastoNoAnoComparadoCentavos: gastoNoAnoComparado,
      diferencaDoMesAnteriorCentavos: diferenca(gastoCentavos, gastoNoMesAnterior),
      diferencaDoAnoComparadoCentavos: diferenca(gastoCentavos, gastoNoAnoComparado),
    };
  });
  const totalCentavos = somar(gastosDoAno);
  const totalDoAnoComparadoCentavos = gastosDoAnoComparado && somar(gastosDoAnoComparado);
  return {
    periodos,
    totalCentavos,
    totalDoAnoComparadoCentavos,
    diferencaDoAnoComparadoCentavos: diferenca(totalCentavos, totalDoAnoComparadoCentavos),
    maiorGastoCentavos: Math.max(0, ...gastosDoAno, ...(gastosDoAnoComparado ?? [])),
  };
}

function diferenca(atual, anterior) {
  return anterior === undefined ? undefined : atual - anterior;
}

function somar(valores) {
  return valores.reduce((soma, valor) => soma + valor, 0);
}
