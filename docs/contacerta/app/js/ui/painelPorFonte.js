import { temVariasFontes } from '../dominio/fontes.js';
import { PERIODO } from '../dominio/orcamento.js';
import { TITULO_DO_PERIODO } from './abasDasQuinzenas.js';
import { cabecalhoDePeriodo, ouvirTrocaDePeriodo } from './cabecalhoDePeriodo.js';
import { escaparHtml } from './formatacao.js';
import { nomeDaFonte } from './nomesDasFontes.js';

/** Além dos períodos do mês (o mês inteiro ou as duas quinzenas), o relatório mostra o ano. */
export const VISAO_DO_ANO = 'ano';

const TITULO_DA_VISAO = { ...TITULO_DO_PERIODO, [PERIODO.MES_INTEIRO]: 'porFonte.mes', [VISAO_DO_ANO]: 'porFonte.ano' };

/**
 * Relatório "Recebimentos e gastos por fonte", do período (mês ou quinzena) ou do ano: os totais e um cartão por fonte, com o saldo, barras de
 * recebido, gasto e guardado (na mesma escala em todos os cartões) e, ao tocar, o que foi somado.
 * Só com o salário no cadastro, convida a cadastrar outras fontes.
 */
export function criarPainelPorFonte(container, { local, aoTrocarPeriodo, aoTrocarVisao, aoCadastrarFontes }) {
  ouvirTrocaDePeriodo(container, aoTrocarPeriodo);
  container.addEventListener('click', (evento) => {
    const botao = evento.target.closest('button');
    if (botao?.dataset.visao) aoTrocarVisao(botao.dataset.visao);
    if (botao?.dataset.acao === 'cadastrar-fontes') aoCadastrarFontes();
  });

  /**
   * @param {{ visao: string, periodos: string[], ano: number, mes: number, totais: object, fontes: object[] }} dados
   *   `periodos` são os do mês na visão escolhida, um por aba antes do ano; `visao`, a aba aberta; `fontes` vem de `detalharPorFonte`
   */
  function renderizar({ visao, periodos, ano, mes, totais, fontes }) {
    const { t } = local;
    const maiorValor = Math.max(...fontes.flatMap(({ recebido, gasto, guardado }) => [recebido, gasto, guardado]));
    const ehDoAno = visao === VISAO_DO_ANO;
    container.innerHTML = `
      ${abasDaVisao([...periodos, VISAO_DO_ANO], visao, t)}
      ${cabecalhoDePeriodo({
        titulo: ehDoAno ? String(ano) : local.mesEAno({ ano, mes }),
        rotuloAnterior: t(ehDoAno ? 'periodo.anoAnterior' : 'periodo.mesAnterior'),
        rotuloSeguinte: t(ehDoAno ? 'periodo.anoSeguinte' : 'periodo.mesSeguinte'),
      })}
      ${cartaoDosTotais(totais, local)}
      ${temVariasFontes() ? '' : conviteParaCadastrar(t)}
      ${fontes.map((fonte) => cartaoDaFonte(fonte, maiorValor, local)).join('')}`;
  }

  return { renderizar };
}

function abasDaVisao(visoes, aberta, t) {
  return `
    <div class="abas-quinzena" role="tablist" aria-label="${t('porFonte.periodo')}">
      ${visoes.map((visao) => `
        <button type="button" class="aba-quinzena aba-quinzena--simples" role="tab" aria-selected="${visao === aberta}" data-visao="${visao}">
          <span class="aba-quinzena__titulo">${t(TITULO_DA_VISAO[visao])}</span>
        </button>`).join('')}
    </div>`;
}

function cartaoDosTotais({ recebido, gasto, guardado, saldo }, { t, formatarMoeda }) {
  const total = (rotulo, centavos) => `
        <div class="total"><span class="total__rotulo">${rotulo}</span>
          <strong class="total__valor ${classeDeNegativo(centavos)}">${formatarMoeda(centavos)}</strong></div>`;
  return `
      <section class="resumo-mes" aria-label="${t('porFonte.todas')}">
        ${total(t('mes.recebido'), recebido)}
        ${total(t('mes.gasto'), gasto)}
        ${total(t('mes.guardado'), guardado)}
        ${total(t('mes.saldo'), saldo)}
      </section>`;
}

function conviteParaCadastrar(t) {
  return `
      <section class="cartao">
        <p class="por-fonte__convite">${t('porFonte.soSalario')}</p>
        <button type="button" class="botao-secundario" data-acao="cadastrar-fontes">${t('porFonte.cadastrar')}</button>
      </section>`;
}

function cartaoDaFonte({ fonte, recebido, gasto, guardado, saldo, recebimentos, gastos, guardados }, maiorValor, local) {
  const { t, formatarMoeda } = local;
  const temMovimento = recebido + gasto + guardado > 0;
  const barra = (tipo, centavos) => `
          <li class="por-fonte__linha por-fonte__linha--${tipo}">
            <span>${t(`mes.${tipo}`)}</span><strong>${formatarMoeda(centavos)}</strong>
            <span class="por-fonte__barra" aria-hidden="true"><span style="width: ${(centavos / maiorValor) * 100}%"></span></span>
          </li>`;
  return `
      <section class="cartao por-fonte" data-fonte="${escaparHtml(fonte)}">
        <header class="por-fonte__topo">
          <h3>${escaparHtml(nomeDaFonte(local, fonte))}</h3>
          <span class="por-fonte__saldo"><small>${t('mes.saldo')}</small> <strong class="${classeDeNegativo(saldo)}">${formatarMoeda(saldo)}</strong></span>
        </header>
        ${temMovimento ? `
        <ul class="por-fonte__barras">
          ${barra('recebido', recebido)}
          ${barra('gasto', gasto)}
          ${guardado > 0 ? barra('guardado', guardado) : ''}
        </ul>` : `<p class="lista-vazia">${t('porFonte.semMovimento')}</p>`}
        ${temMovimento ? `
        <details class="por-fonte__detalhes">
          <summary>${t('porFonte.verLancamentos')}</summary>
          ${listaDeItens(t('mes.recebimentos'), recebimentos, local)}
          ${listaDeItens(t('mes.gastos'), gastos, local)}
          ${listaDeItens(t('mes.guardado'), guardados, local)}
        </details>` : ''}
      </section>`;
}

function listaDeItens(titulo, itens, { formatarMoeda }) {
  if (itens.length === 0) return '';
  return `
          <h4>${titulo}</h4>
          <ul class="lista-resumo">
            ${itens.map(({ descricao, totalCentavos }) => `<li><span>${escaparHtml(descricao)}</span><span>${formatarMoeda(totalCentavos)}</span></li>`).join('')}
          </ul>`;
}

function classeDeNegativo(centavos) {
  return centavos < 0 ? 'valor--negativo' : '';
}
