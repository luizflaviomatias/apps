import { MESES_NO_ANO } from '../dominio/orcamento.js';
import { ICONE } from './icones.js';

const ID_DOS_MESES = 'meses-do-ano';

/**
 * Mês aberto, com setas para o anterior e o seguinte. Tocar no nome abre o ano (com setas) e os 12 meses;
 * escolher um mês os recolhe de novo. Listeners registrados uma única vez.
 */
export function criarSeletorDeMes(container, { local, aoSelecionarMes, aoDeslocarMes, aoTrocarAno }) {
  let mesesAbertos = false;
  let dadosNaTela;

  container.addEventListener('click', (evento) => {
    const botao = evento.target.closest('button[data-acao]');
    if (!botao) return;
    const acoes = {
      'mes-anterior': () => aoDeslocarMes(-1),
      'mes-seguinte': () => aoDeslocarMes(+1),
      'abrir-meses': () => mostrarMeses(!mesesAbertos),
      'ano-anterior': () => aoTrocarAno(-1),
      'ano-seguinte': () => aoTrocarAno(+1),
      'selecionar-mes': () => {
        mostrarMeses(false);
        aoSelecionarMes(Number(botao.dataset.mes));
      },
    };
    acoes[botao.dataset.acao]?.();
  });

  function mostrarMeses(abertos) {
    mesesAbertos = abertos;
    renderizar(dadosNaTela);
    container.querySelector('[data-acao="abrir-meses"]').focus();
  }

  /** @param {{ ano: number, mesSelecionado: number, mesAtual?: number }} dados `mesAtual` só vem no ano de hoje */
  function renderizar(dados) {
    dadosNaTela = dados;
    const { t } = local;
    const titulo = local.mesEAno({ ano: dados.ano, mes: dados.mesSelecionado });
    container.innerHTML = `
      <div class="mes-aberto">
        <button type="button" class="botao-icone" data-acao="mes-anterior" aria-label="${t('periodo.mesAnterior')}">${ICONE.anterior}</button>
        <h2 class="mes-aberto__titulo">
          <button type="button" data-acao="abrir-meses" aria-expanded="${mesesAbertos}" aria-controls="${ID_DOS_MESES}"
                  aria-label="${titulo}. ${t('mes.escolher')}"><span>${titulo}</span>${mesesAbertos ? ICONE.subir : ICONE.descer}</button>
        </h2>
        <button type="button" class="botao-icone" data-acao="mes-seguinte" aria-label="${t('periodo.mesSeguinte')}">${ICONE.seguinte}</button>
      </div>
      <div class="cartao seletor-mes" id="${ID_DOS_MESES}" ${mesesAbertos ? '' : 'hidden'}>${mesesAbertos ? anoComOsMeses(dados, local) : ''}</div>`;
  }

  return { renderizar };
}

function anoComOsMeses({ ano, mesSelecionado, mesAtual }, local) {
  return `
      <div class="seletor-mes__cabecalho">
        <button type="button" class="botao-icone" data-acao="ano-anterior" aria-label="${local.t('periodo.anoAnterior')}">${ICONE.anterior}</button>
        <h3 class="seletor-mes__titulo">${ano}</h3>
        <button type="button" class="botao-icone" data-acao="ano-seguinte" aria-label="${local.t('periodo.anoSeguinte')}">${ICONE.seguinte}</button>
      </div>
      <div class="seletor-mes__grade">
        ${Array.from({ length: MESES_NO_ANO }, (_, mes) => botaoDoMes(mes, mesSelecionado, mesAtual, local)).join('')}
      </div>`;
}

function botaoDoMes(mes, mesSelecionado, mesAtual, local) {
  const classes = [
    'seletor-mes__mes',
    mes === mesSelecionado && 'seletor-mes__mes--selecionado',
    mes === mesAtual && 'seletor-mes__mes--atual',
  ].filter(Boolean).join(' ');
  return `
    <button type="button" class="${classes}" data-acao="selecionar-mes" data-mes="${mes}"
            aria-pressed="${mes === mesSelecionado}" aria-label="${local.nomeDoMes(mes)}">
      ${local.nomeAbreviadoDoMes(mes)}
    </button>`;
}
