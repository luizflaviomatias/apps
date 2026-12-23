import { SITUACAO_DO_TETO } from '../dominio/planejamento.js';
import { ICONE } from './icones.js';

/**
 * Planos: um cartão para cada área do planejamento, com a situação dela em uma linha; tocar abre a área.
 * Área ainda vazia mostra para que serve.
 */
export function criarTelaPlanos(container, { local, aoEscolherTela }) {
  container.addEventListener('click', (evento) => {
    const cartao = evento.target.closest('[data-tela]');
    if (cartao) aoEscolherTela(cartao.dataset.tela);
  });

  /**
   * @param {{ reserva: { saldoCentavos: number, temMeta: boolean, percentual: number }, tetos: Array<{ situacao: string }>,
   *           dividas: { totalCentavos: number }, objetivos: Array<{ guardadoCentavos: number, valorCentavos: number }> }} dados
   */
  function renderizar({ reserva, tetos, dividas, objetivos }) {
    const { t } = local;
    container.innerHTML = `
      <h2 class="planos__titulo">${t('planos.titulo')}</h2>
      <ul class="planos">
        ${cartao('reserva', situacaoDaReserva(reserva), reserva.temMeta ? reserva.percentual : undefined)}
        ${cartao('dividas', situacaoDasDividas(dividas))}
        ${cartao('objetivos', situacaoDosObjetivos(objetivos), percentualDosObjetivos(objetivos))}
        ${cartao('tetos', situacaoDosTetos(tetos))}
      </ul>`;
  }

  function cartao(area, situacao, percentual) {
    const { t } = local;
    return `
        <li><button type="button" class="cartao planos__cartao" data-tela="${area}">
          <span class="planos__texto">
            <strong>${t(`${area}.titulo`)}</strong>
            <span>${situacao ?? t(`${area}.descricao`)}</span>
            ${percentual === undefined ? '' : `<span class="planos__barra" aria-hidden="true"><span style="width: ${percentual}%"></span></span>`}
          </span>${ICONE.seguinte}
        </button></li>`;
  }

  function situacaoDaReserva({ saldoCentavos, temMeta, percentual }) {
    const guardado = local.formatarMoeda(saldoCentavos);
    if (temMeta) return local.t('planos.reservaComMeta', { guardado, percentual });
    return saldoCentavos > 0 ? local.t('planos.guardado', { guardado }) : undefined;
  }

  function situacaoDasDividas({ totalCentavos }) {
    return totalCentavos > 0 ? local.t('planos.faltaPagar', { valor: local.formatarMoeda(totalCentavos) }) : undefined;
  }

  function situacaoDosObjetivos(objetivos) {
    if (objetivos.length === 0) return undefined;
    const { guardado, meta } = somarObjetivos(objetivos);
    return local.t('planos.objetivos', { guardado: local.formatarMoeda(guardado), meta: local.formatarMoeda(meta) });
  }

  function situacaoDosTetos(tetos) {
    if (tetos.length === 0) return undefined;
    const emAlerta = tetos.filter(({ situacao }) => situacao !== SITUACAO_DO_TETO.TRANQUILO).length;
    return emAlerta === 0 ? local.t('planos.tetosEmOrdem') : local.t('planos.tetosEmAlerta', { n: emAlerta });
  }

  return { renderizar };
}

function somarObjetivos(objetivos) {
  return objetivos.reduce(({ guardado, meta }, { guardadoCentavos, valorCentavos }) =>
    ({ guardado: guardado + guardadoCentavos, meta: meta + valorCentavos }), { guardado: 0, meta: 0 });
}

function percentualDosObjetivos(objetivos) {
  const { guardado, meta } = somarObjetivos(objetivos);
  return meta === 0 ? undefined : Math.min(100, Math.round((guardado / meta) * 100));
}
