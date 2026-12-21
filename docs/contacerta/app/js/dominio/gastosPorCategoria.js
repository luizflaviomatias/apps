// Gráfico de gastos: quanto do gasto de um mês foi para cada grupo e para cada categoria.
import { ehCategoriaConhecida, gruposDeCategorias } from './categorias.js';
import { TIPO } from './orcamento.js';

/**
 * Os três grupos vêm sempre, na ordem fixa, mesmo zerados (a cor de cada um não muda de um mês para o outro), com as
 * categorias do cadastro. Gastos sem categoria (ou com uma que saiu do cadastro) são somados à parte; sem valor não contam.
 * @returns {{ totalCentavos: number, semCategoriaCentavos: number,
 *             grupos: Array<{ grupo: string, totalCentavos: number,
 *                             categorias: Array<{ categoria: string, totalCentavos: number }> }> }}
 */
export function resumirGastosPorCategoria(lancamentos) {
  const gastos = lancamentos.filter(({ tipo, valorCentavos }) => tipo === TIPO.DESPESA && valorCentavos > 0);
  const totalDaCategoria = (categoria) => somar(gastos.filter((gasto) => gasto.categoria === categoria));
  const grupos = gruposDeCategorias().map(({ grupo, categorias }) => {
    const totais = categorias.map((categoria) => ({ categoria, totalCentavos: totalDaCategoria(categoria) }));
    return { grupo, totalCentavos: totais.reduce((soma, { totalCentavos }) => soma + totalCentavos, 0), categorias: totais };
  });
  return {
    totalCentavos: somar(gastos),
    semCategoriaCentavos: somar(gastos.filter((gasto) => !ehCategoriaConhecida(gasto.categoria))),
    grupos,
  };
}

function somar(gastos) {
  return gastos.reduce((soma, { valorCentavos }) => soma + valorCentavos, 0);
}
