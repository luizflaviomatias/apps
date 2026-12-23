import { FONTE_PADRAO, fonteDoLancamento, fontesEmUso } from '../dominio/fontes.js';
import { escaparHtml } from './formatacao.js';

/** Nome da fonte, em texto puro (quem põe no HTML escapa). O do salário vem do idioma; fonte que saiu do cadastro é salário. */
export function nomeDaFonte({ t }, id) {
  return fontesEmUso().find((fonte) => fonte.id === id)?.nome ?? t(`fonte.${FONTE_PADRAO}`);
}

/** As fontes do cadastro como opções de um `<select>`, com a escolhida marcada (sem escolha, o salário). */
export function opcoesDeFonte(local, escolhida) {
  const marcada = fonteDoLancamento({ fonte: escolhida });
  return fontesEmUso().map(({ id }) =>
    `<option value="${escaparHtml(id)}" ${id === marcada ? 'selected' : ''}>${escaparHtml(nomeDaFonte(local, id))}</option>`).join('');
}
