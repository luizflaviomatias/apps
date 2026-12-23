import { ErroValorInvalido } from '../dominio/dinheiro.js';
import { MODO } from '../dominio/orcamento.js';
import { DIAS_DE_TESTE } from '../testeGratis.js';
import { escaparHtml } from './formatacao.js';

const ICONE_DO_MODO = {
  [MODO.MENSAL]: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  [MODO.QUINZENAL]: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4M12 10v11"/>',
};
const PASSO = Object.freeze({ MODO: 'modo', RENDA: 'renda', CONTAS: 'contas' });
const ORDEM_DOS_PASSOS = [PASSO.MODO, PASSO.RENDA, PASSO.CONTAS];

/**
 * Primeira abertura, em três perguntas: por mês ou por quinzena, quanto entra e quais são as contas de todo mês.
 * As duas últimas podem ser puladas; no fim, o mês já abre com um saldo de verdade.
 * @param {{ local: object, linhasDoModelo: () => { recebimentos: string[], gastos: string[] },
 *           aoEscolherModo: (modo: string) => void, aoConcluir: (valores: Record<string, number>) => void,
 *           emTeste?: () => boolean }} dependencias
 *   aoConcluir recebe os centavos de cada linha preenchida
 */
export function criarTelaBoasVindas(container, { local, linhasDoModelo, aoEscolherModo, aoConcluir, emTeste = () => false }) {
  let passo = PASSO.MODO;
  /** O que foi digitado em cada linha, como texto: trocar o idioma no meio não apaga. */
  let digitados = new Map();

  container.addEventListener('click', (evento) => {
    const cartao = evento.target.closest('[data-modo]');
    if (cartao) {
      passo = PASSO.RENDA;
      return aoEscolherModo(cartao.dataset.modo);
    }
    if (evento.target.closest('[data-acao="pular"]')) {
      for (const { name } of container.querySelectorAll('.boas-vindas input')) digitados.delete(name);
      avancar();
    }
  });
  container.addEventListener('input', ({ target }) => digitados.set(target.name, target.value));
  container.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const recusado = [...evento.target.querySelectorAll('input')].find((campo) => lerCentavos(campo.value) === undefined);
    if (recusado) return mostrarErro(recusado);
    avancar();
  });

  function avancar() {
    if (passo === PASSO.CONTAS) return concluir();
    passo = PASSO.CONTAS;
    renderizar();
    window.scrollTo(0, 0);
  }

  function concluir() {
    const { recebimentos, gastos } = linhasDoModelo();
    const linhas = [...comNome('renda', recebimentos), ...comNome('conta', gastos)];
    const valores = linhas.map(({ campo, descricao }) => [descricao, lerCentavos(digitados.get(campo) ?? '')]);
    passo = PASSO.MODO;
    digitados = new Map();
    aoConcluir(Object.fromEntries(valores.filter(([, centavos]) => centavos > 0)));
  }

  /** @returns {number | undefined} em branco vale zero; `undefined` se não for um valor */
  function lerCentavos(texto) {
    if (texto.trim() === '') return 0;
    try {
      return local.converterParaCentavos(texto);
    } catch (erro) {
      if (!(erro instanceof ErroValorInvalido)) throw erro;
      return undefined;
    }
  }

  function mostrarErro(campo) {
    container.querySelector('[data-campo="erro"]').textContent = local.t('dialogo.erroValor', { exemplo: local.valorDeExemplo() });
    campo.focus();
  }

  function renderizar() {
    const telas = { [PASSO.MODO]: perguntaDoModo, [PASSO.RENDA]: perguntaDaRenda, [PASSO.CONTAS]: perguntaDasContas };
    container.innerHTML = `<div class="boas-vindas">${telas[passo]()}</div>`;
  }

  function perguntaDoModo() {
    const { t } = local;
    return `
        <p class="boas-vindas__saudacao">${t('modo.boasVindas')}</p>
        <h2 class="boas-vindas__pergunta">${t('modo.pergunta')}</h2>
        <div class="boas-vindas__opcoes">
          ${[MODO.MENSAL, MODO.QUINZENAL].map((modo) => `
            <button type="button" class="cartao-modo" data-modo="${modo}">
              <svg class="icone" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"
                   stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONE_DO_MODO[modo]}</svg>
              <span class="cartao-modo__texto">
                <strong>${t(`modo.${modo}`)}</strong>
                <span>${t(`modo.${modo}.descricao`)}</span>
              </span>
            </button>`).join('')}
        </div>
        <p class="boas-vindas__nota">${t('modo.explicacao')}</p>
        ${emTeste() ? `<p class="boas-vindas__nota" data-campo="teste">${t('teste.boasVindas', { dias: DIAS_DE_TESTE })} ${t('assinatura.preco')}</p>` : ''}`;
  }

  const perguntaDaRenda = () => perguntaDeValores({
    campos: comNome('renda', linhasDoModelo().recebimentos), pergunta: 'comeco.renda', nota: 'comeco.rendaNota', continuar: 'comeco.continuar',
  });
  const perguntaDasContas = () => perguntaDeValores({
    campos: comNome('conta', linhasDoModelo().gastos), pergunta: 'comeco.contas', nota: 'comeco.contasNota', continuar: 'comeco.concluir',
  });

  function perguntaDeValores({ campos, pergunta, nota, continuar }) {
    const { t } = local;
    return `
        <p class="boas-vindas__saudacao">${t('comeco.passo', { n: ORDEM_DOS_PASSOS.indexOf(passo) + 1, total: ORDEM_DOS_PASSOS.length })}</p>
        <h2 class="boas-vindas__pergunta">${t(pergunta)}</h2>
        <form class="cartao boas-vindas__valores" novalidate>
          <p>${t(nota)}</p>
          ${campos.map(({ campo, descricao }) => `
          <label><span>${escaparHtml(descricao)}</span>
            <input name="${campo}" value="${escaparHtml(digitados.get(campo) ?? '')}" inputmode="decimal" autocomplete="off"
                   placeholder="${local.formatarParaEdicao(0)}" enterkeyhint="next"></label>`).join('')}
          <p class="dialogo__erro" data-campo="erro" role="alert"></p>
          <div class="dialogo__acoes">
            <button type="button" class="botao-secundario" data-acao="pular">${t('comeco.pular')}</button>
            <button type="submit" class="botao-primario">${t(continuar)}</button>
          </div>
        </form>`;
  }

  return { renderizar };
}

const comNome = (prefixo, descricoes) => descricoes.map((descricao, indice) => ({ campo: `${prefixo}-${indice}`, descricao }));
