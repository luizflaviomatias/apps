// Inflação oficial do Brasil (IPCA, IBGE) para comparar anos sem confundir "gastei mais" com "os preços subiram".

/**
 * IPCA acumulado em cada ano fechado (janeiro a dezembro), em %. Fonte: IBGE.
 * Ao virar o ano, acrescente o IPCA do ano que fechou (o IBGE divulga em janeiro).
 */
export const IPCA_ANUAL = Object.freeze({
  2010: 5.91, 2011: 6.50, 2012: 5.84, 2013: 5.91, 2014: 6.41,
  2015: 10.67, 2016: 6.29, 2017: 2.95, 2018: 3.75, 2019: 4.31,
  2020: 4.52, 2021: 10.06, 2022: 5.79, 2023: 4.62, 2024: 4.83,
  2025: 4.26,
});

/**
 * Quanto os preços de `anoDeOrigem` subiram até `anoDeDestino`: o IPCA acumulado dos anos de `anoDeOrigem`
 * até o anterior a `anoDeDestino` (ex.: de 2024 para 2026, o IPCA de 2024 e o de 2025).
 * É uma aproximação para comparar gastos de um ano com os de outro. Sem o IPCA de algum desses anos, devolve undefined.
 * @returns {{ fator: number, percentual: number, ultimoAno: number } | undefined}
 */
export function inflacaoEntreAnos(anoDeOrigem, anoDeDestino, tabela = IPCA_ANUAL) {
  if (!(anoDeOrigem < anoDeDestino)) return undefined;
  let fator = 1;
  for (let ano = anoDeOrigem; ano < anoDeDestino; ano += 1) {
    if (tabela[ano] === undefined) return undefined;
    fator *= 1 + tabela[ano] / 100;
  }
  return { fator, percentual: Math.round((fator - 1) * 1000) / 10, ultimoAno: anoDeDestino - 1 };
}

/** Os valores de um ano levados aos preços de outro ano (centavos inteiros). */
export function corrigirPelaInflacao(valoresCentavos, { fator }) {
  return valoresCentavos.map((centavos) => Math.round(centavos * fator));
}
