import { SITUACAO_DO_TETO } from '../dominio/planejamento.js';
import { escaparHtml } from './formatacao.js';
import { nomeDaCategoria } from './nomesDasCategorias.js';

/**
 * Faixa na tela do mês com as categorias que chegaram a 80% do teto ou passaram dele.
 * "Ver planejamento" avisa `aoVerPlanejamento`. Sem categorias em alerta, a faixa some.
 */
export function criarFaixaDeTetos(elemento, { local, aoVerPlanejamento }) {
  elemento.addEventListener('click', (evento) => {
    if (evento.target.closest('button[data-acao="ver-planejamento"]')) aoVerPlanejamento();
  });

  /** @param {ReturnType<typeof import('../dominio/planejamento.js').tetosEmAlerta>} alertas */
  function renderizar(alertas) {
    elemento.hidden = alertas.length === 0;
    if (alertas.length === 0) return;
    const { t, formatarMoeda } = local;
    elemento.innerHTML = `
      ${alertas.map(({ categoria, situacao, percentual, gastoCentavos, tetoCentavos }) => `
      <p class="faixa-vencimentos__texto" role="status">${t(situacao === SITUACAO_DO_TETO.ESTOUROU ? 'teto.estourou' : 'teto.perto', {
        categoria: `<strong>${escaparHtml(nomeDaCategoria(local, categoria))}</strong>`, n: percentual, gasto: formatarMoeda(gastoCentavos), teto: formatarMoeda(tetoCentavos),
      })}</p>`).join('')}
      <div class="faixa-vencimentos__acoes">
        <button type="button" class="faixa-vencimentos__ver" data-acao="ver-planejamento">${t('teto.verPlanejamento')}</button>
      </div>`;
  }

  function esconder() {
    elemento.hidden = true;
  }

  return { renderizar, esconder };
}
