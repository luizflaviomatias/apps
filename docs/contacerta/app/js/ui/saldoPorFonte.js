import { temVariasFontes } from '../dominio/fontes.js';
import { escaparHtml } from './formatacao.js';
import { nomeDaFonte } from './nomesDasFontes.js';

/**
 * Cartão "Saldo por fonte" dos resumos: fechado até a pessoa tocar. Só aparece com mais de uma fonte no cadastro.
 * @param {Array<{ fonte: string, recebido: number, gasto: number, guardado: number, saldo: number, anterior?: number }>} saldos
 */
export function cartaoDoSaldoPorFonte(saldos, local, { aberto }) {
  if (!temVariasFontes()) return '';
  return `
    <details class="cartao saldo-por-fonte" ${aberto ? 'open' : ''}>
      <summary>${local.t('fontes.saldoPorFonte')}</summary>
      <ul class="saldo-por-fonte__lista">${linhasDoSaldoPorFonte(saldos, local)}</ul>
    </details>`;
}

/** O cartão está aberto agora? A tela pergunta antes de se redesenhar, para ele não fechar sozinho. */
export function saldoPorFonteEstaAberto(container) {
  return container.querySelector('.saldo-por-fonte')?.hasAttribute('open') ?? false;
}

/** Durante a digitação de um valor, só as linhas mudam. */
export function atualizarSaldoPorFonte(container, saldos, local) {
  const lista = container.querySelector('.saldo-por-fonte__lista');
  if (lista) lista.innerHTML = linhasDoSaldoPorFonte(saldos, local);
}

function linhasDoSaldoPorFonte(saldos, local) {
  const { t, formatarMoeda } = local;
  const valor = (centavos) => `<strong class="${centavos < 0 ? 'valor--negativo' : ''}">${formatarMoeda(centavos)}</strong>`;
  return saldos.map(({ fonte, recebido, gasto, guardado, saldo, anterior = 0 }) => `
    <li data-fonte="${escaparHtml(fonte)}">
      <span class="saldo-por-fonte__topo"><span>${escaparHtml(nomeDaFonte(local, fonte))}</span>${valor(saldo)}</span>
      <small>${t('fontes.detalheDoSaldo', { recebido: formatarMoeda(recebido), gasto: formatarMoeda(gasto), guardado: formatarMoeda(guardado) })}</small>
      ${anterior === 0 ? '' : `<small>${t('fontes.comMesesAnteriores')} ${valor(saldo + anterior)}</small>`}
    </li>`).join('');
}
