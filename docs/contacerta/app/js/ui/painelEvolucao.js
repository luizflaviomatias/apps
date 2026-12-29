import { MESES_NO_ANO } from '../dominio/orcamento.js';
import { nomeNoAno } from './abasDasQuinzenas.js';
import { cabecalhoDePeriodo, ouvirTrocaDePeriodo } from './cabecalhoDePeriodo.js';
import { descreverDiferenca } from './diferenca.js';

const LARGURA = 320;
const ALTURA = 190;
const AREA = Object.freeze({ esquerda: 52, direita: 10, topo: 12, base: 24 });
const DIVISOES_DO_EIXO = 2;
const PASSOS_DA_ESCALA = [1, 2, 2.5, 5, 10];
const TOPO_DA_ESCALA_SEM_GASTOS = 100;
const SEM_COMPARACAO = '';

/**
 * Relatório "Evolução dos gastos": linha com o gasto de cada mês (ou quinzena) do ano e a tabela com os mesmos valores, com a
 * diferença para o mês anterior (na quinzena, para a mesma quinzena dele). Em "Comparar com", a pessoa escolhe outro ano que tenha lançamentos: ele entra como
 * segunda linha no gráfico e como coluna na tabela (mesmo mês ou quinzena daquele ano). Avisa `aoEscolherAnoComparado(ano)`,
 * com `undefined` para "Não comparar".
 * Com `inflacao` (ano comparado mais antigo, em real), o ano comparado aparece também corrigido pelo IPCA:
 * uma terceira linha tracejada no gráfico e a diferença "descontada a inflação" no resumo.
 */
export function criarPainelEvolucao(container, { local, aoTrocarAno, aoEscolherAnoComparado }) {
  ouvirTrocaDePeriodo(container, aoTrocarAno);
  container.addEventListener('change', (evento) => {
    if (!evento.target.matches('[data-campo="ano-comparado"]')) return;
    aoEscolherAnoComparado(evento.target.value === SEM_COMPARACAO ? undefined : Number(evento.target.value));
  });

  /**
   * @param {{ ano: number, anoComparado?: number, anosParaComparar: number[], periodos: Array<{ mes: number, periodo: string }>,
   *           evolucao: ReturnType<import('../dominio/evolucaoDeGastos.js').resumirEvolucaoDosGastos> }} dados
   */
  function renderizar({ ano, anoComparado, anosParaComparar, periodos, evolucao, inflacao }) {
    const { t } = local;
    container.innerHTML = `
      ${cabecalhoDePeriodo({
        titulo: t('evolucao.titulo', { ano }), rotuloAnterior: t('periodo.anoAnterior'), rotuloSeguinte: t('periodo.anoSeguinte'),
      })}
      ${resumoDoAno(anoComparado, evolucao, local, inflacao)}
      <section class="cartao grafico-evolucao">
        ${escolhaDoAnoComparado(anoComparado, anosParaComparar, t)}
        ${anoComparado === undefined ? '' : legenda(ano, anoComparado, inflacao, t)}
        ${graficoDeLinhas(ano, periodos, evolucao, local, inflacao)}
      </section>
      ${tabelaPorPeriodo(anoComparado, periodos, evolucao, local)}`;
  }

  return { renderizar };
}

function resumoDoAno(anoComparado, { totalCentavos, diferencaDoAnoComparadoCentavos }, local, inflacao) {
  const { t, formatarMoeda } = local;
  return `
    <section class="resumo-contas" aria-label="${t('evolucao.total')}">
      <span class="resumo-contas__rotulo">${t('evolucao.total')}</span>
      <strong class="resumo-contas__valor">${formatarMoeda(totalCentavos)}</strong>
      ${anoComparado === undefined ? '' : `
      <span class="resumo-contas__detalhe">${fraseDaComparacao(anoComparado, diferencaDoAnoComparadoCentavos, local)}</span>`}
      ${inflacao ? `
      <span class="resumo-contas__detalhe">${fraseDaInflacao(anoComparado, totalCentavos - inflacao.totalCorrigidoCentavos, inflacao, local)}</span>` : ''}
    </section>`;
}

/** "Descontada a inflação (IPCA de 4,3%), você gastou R$ 1.200 a mais que em 2025." */
function fraseDaInflacao(anoComparado, diferencaCentavos, { percentual }, { t, formatarMoeda, formatarNumero }) {
  const chave = diferencaCentavos > 0 ? 'evolucao.inflacao.mais' : 'evolucao.inflacao.menos';
  if (diferencaCentavos === 0) return t('evolucao.inflacao.igual', { ano: anoComparado, ipca: formatarNumero(percentual) });
  return t(chave, { valor: formatarMoeda(Math.abs(diferencaCentavos)), ano: anoComparado, ipca: formatarNumero(percentual) });
}

function fraseDaComparacao(anoComparado, diferencaCentavos, { t, formatarMoeda }) {
  if (diferencaCentavos === 0) return t('evolucao.igualAoAno', { ano: anoComparado });
  const chave = diferencaCentavos > 0 ? 'evolucao.maisQueOAno' : 'evolucao.menosQueOAno';
  return t(chave, { valor: formatarMoeda(Math.abs(diferencaCentavos)), ano: anoComparado });
}

function escolhaDoAnoComparado(anoComparado, anosParaComparar, t) {
  if (anosParaComparar.length === 0) return `<p class="grafico-evolucao__aviso">${t('evolucao.semOutroAno')}</p>`;
  const opcao = (valor, texto) => `<option value="${valor}" ${valor === (anoComparado ?? SEM_COMPARACAO) ? 'selected' : ''}>${texto}</option>`;
  return `
    <label class="escolha-de-ano">
      <span>${t('evolucao.compararCom')}</span>
      <select data-campo="ano-comparado">
        ${opcao(SEM_COMPARACAO, t('evolucao.naoComparar'))}
        ${anosParaComparar.map((ano) => opcao(ano, ano)).join('')}
      </select>
    </label>`;
}

function legenda(ano, anoComparado, inflacao, t) {
  return `
    <ul class="legenda-evolucao">
      <li><span class="legenda-evolucao__marca legenda-evolucao__marca--atual" aria-hidden="true"></span>${ano}</li>
      <li><span class="legenda-evolucao__marca legenda-evolucao__marca--comparado" aria-hidden="true"></span>${anoComparado}</li>
      ${inflacao ? `<li><span class="legenda-evolucao__marca legenda-evolucao__marca--corrigido" aria-hidden="true"></span>${t('evolucao.inflacao.legenda', { ano: anoComparado })}</li>` : ''}
    </ul>`;
}

function graficoDeLinhas(ano, periodos, { periodos: gastos, maiorGastoCentavos, totalDoAnoComparadoCentavos }, local, inflacao) {
  const comparando = totalDoAnoComparadoCentavos !== undefined;
  const topo = topoDaEscala(Math.max(maiorGastoCentavos, ...(inflacao?.gastosCorrigidos ?? [])));
  const larguraUtil = LARGURA - AREA.esquerda - AREA.direita;
  const alturaUtil = ALTURA - AREA.topo - AREA.base;
  const x = (indice) => AREA.esquerda + (larguraUtil * indice) / (gastos.length - 1);
  const y = (centavos) => AREA.topo + alturaUtil * (1 - centavos / topo);
  const pontos = (valores) => valores.map((centavos, indice) => `${x(indice).toFixed(1)},${y(centavos).toFixed(1)}`).join(' ');

  const linhasDoEixo = Array.from({ length: DIVISOES_DO_EIXO + 1 }, (_, divisao) => (topo * divisao) / DIVISOES_DO_EIXO)
    .map((centavos) => `
      <line class="grafico-evolucao__grade" x1="${AREA.esquerda}" x2="${LARGURA - AREA.direita}" y1="${y(centavos)}" y2="${y(centavos)}"/>
      <text class="grafico-evolucao__rotulo" x="${AREA.esquerda - 6}" y="${y(centavos) + 3}" text-anchor="end">${local.formatarMoedaResumida(centavos)}</text>`);
  const periodosPorMes = gastos.length / MESES_NO_ANO;
  const nomesDosMeses = Array.from({ length: MESES_NO_ANO }, (_, mes) => `
      <text class="grafico-evolucao__rotulo" x="${x(mes * periodosPorMes).toFixed(1)}" y="${ALTURA - 6}" text-anchor="middle">${local.nomeAbreviadoDoMes(mes)}</text>`);
  const marcadores = gastos.map(({ gastoCentavos }, indice) => `
      <circle class="grafico-evolucao__ponto" cx="${x(indice).toFixed(1)}" cy="${y(gastoCentavos).toFixed(1)}" r="3.5">
        <title>${nomeNoAno(periodos[indice].periodo, `${local.nomeDoMes(periodos[indice].mes)} ${ano}`, local.t)}: ${local.formatarMoeda(gastoCentavos)}</title>
      </circle>`);

  return `
    <svg viewBox="0 0 ${LARGURA} ${ALTURA}" role="img" aria-label="${local.t('evolucao.grafico', { ano })}">
      ${linhasDoEixo.join('')}
      ${nomesDosMeses.join('')}
      ${comparando ? `<polyline class="grafico-evolucao__linha grafico-evolucao__linha--comparado" points="${pontos(gastos.map(({ gastoNoAnoComparadoCentavos }) => gastoNoAnoComparadoCentavos))}"/>` : ''}
      ${comparando && inflacao ? `<polyline class="grafico-evolucao__linha grafico-evolucao__linha--corrigido" points="${pontos(inflacao.gastosCorrigidos)}"/>` : ''}
      <polyline class="grafico-evolucao__linha grafico-evolucao__linha--atual" points="${pontos(gastos.map(({ gastoCentavos }) => gastoCentavos))}"/>
      ${marcadores.join('')}
    </svg>`;
}

/** Arredonda o maior valor para cima até um número "redondo" (1, 2, 2,5 ou 5 vezes uma potência de 10). */
function topoDaEscala(maiorCentavos) {
  if (maiorCentavos === 0) return TOPO_DA_ESCALA_SEM_GASTOS;
  const grandeza = 10 ** Math.floor(Math.log10(maiorCentavos));
  return grandeza * PASSOS_DA_ESCALA.find((passo) => passo * grandeza >= maiorCentavos);
}

function tabelaPorPeriodo(anoComparado, periodos, { periodos: gastos }, local) {
  const { t } = local;
  const comparando = anoComparado !== undefined;
  const ehQuinzenal = periodos.length > MESES_NO_ANO;
  return `
    <section class="cartao">
      <h3>${t(ehQuinzenal ? 'evolucao.tabela.quinzenal' : 'evolucao.tabela')}</h3>
      <div class="tabela-rolavel"><table class="tabela-evolucao">
        <thead><tr>
          <th scope="col">${t(ehQuinzenal ? 'evolucao.quinzena' : 'evolucao.mes')}</th>
          <th scope="col">${t('evolucao.gasto')}</th>
          <th scope="col">${t('evolucao.contraMesAnterior')}</th>
          ${comparando ? `<th scope="col">${t('evolucao.contraAno', { ano: anoComparado })}</th>` : ''}
        </tr></thead>
        <tbody>
          ${gastos.map((gasto, indice) => `
          <tr>
            <th scope="row">${nomeNoAno(periodos[indice].periodo, local.nomeAbreviadoDoMes(periodos[indice].mes), t)}</th>
            <td>${local.formatarMoeda(gasto.gastoCentavos)}</td>
            ${celulaDeDiferenca(gasto.diferencaDoMesAnteriorCentavos, local)}
            ${comparando ? celulaDeDiferenca(gasto.diferencaDoAnoComparadoCentavos, local) : ''}
          </tr>`).join('')}
        </tbody>
      </table></div>
    </section>`;
}

function celulaDeDiferenca(diferencaCentavos, local) {
  const { classe, texto } = descreverDiferenca(diferencaCentavos, local);
  return `<td class="${classe}">${texto}</td>`;
}
