import { ehCategoriaConhecida } from '../dominio/categorias.js';
import { ErroValorInvalido } from '../dominio/dinheiro.js';
import { fonteDoLancamento, fontesEmUso, temVariasFontes } from '../dominio/fontes.js';
import {
  TIPO, lancamentosDoIntervalo, periodosDoMes, totalizar,
} from '../dominio/orcamento.js';
import { totalizarPorFonte } from '../dominio/saldoPorFonte.js';
import { VALOR_OCULTO } from '../i18n/localizacao.js';
import { TITULO_DO_PERIODO, abasDasQuinzenas } from './abasDasQuinzenas.js';
import { escaparHtml } from './formatacao.js';
import { ICONE } from './icones.js';
import { nomeDaCategoria } from './nomesDasCategorias.js';
import { nomeDaFonte } from './nomesDasFontes.js';
import { atualizarSaldoPorFonte, cartaoDoSaldoPorFonte, saldoPorFonteEstaAberto } from './saldoPorFonte.js';

const TEXTOS_DO_GRUPO = {
  [TIPO.RECEITA]: { titulo: 'mes.recebimentos', botao: 'mes.adicionarRecebimento', total: 'recebido' },
  [TIPO.DESPESA]: { titulo: 'mes.gastos', botao: 'mes.adicionarGasto', total: 'gasto' },
};

/**
 * Lançamentos do mês: no modo quinzenal, a 1ª e a 2ª quinzena em abas; no mensal, o mês inteiro num cartão só.
 * Ao digitar um valor, só os totais são redesenhados — o campo em edição mantém o foco.
 * Gasto marcado como pago fica riscado e travado até ser desmarcado.
 * Tocar no dia (com um lápis) abre o lançamento inteiro para editar (`aoEditar`).
 * Cada gasto tem a etiqueta da categoria; ao tocar nela, `aoCategorizar` abre a troca.
 * Com mais de uma fonte de recebimento no cadastro, cada lançamento mostra a sua (`aoTrocarFonte` abre a troca) e o
 * saldo por fonte aparece no fim. Os gastos ficam separados pela fonte que paga, com o total de cada uma.
 * Tocar no título de Recebimentos ou de Gastos mostra ou esconde a lista (`aoAlternarGrupo`); escondida, fica o total.
 * Os lançamentos ainda sem valor ficam recolhidos em "Sem valor (12)"; no mês em que nada tem valor, todos aparecem.
 * Com os valores ocultos, o campo de valor mostra a máscara e não aceita digitação.
 * Totais: o que entrou, o que foi gasto, o que foi guardado (reserva, poupança: não é gasto) e o que sobrou.
 * Cada quinzena tem o seu saldo, sem somar o da outra; o saldo por fonte é o do período aberto.
 */
export function criarGradeDoMes(container, { local, ...acoes }) {
  let periodosExibidos = [];
  let periodoAberto;
  /** O período na tela e, por tipo de lançamento, se "Sem valor" está aberto. */
  let semValor = { periodo: undefined, aberto: {} };

  container.addEventListener('input', (evento) => {
    if (evento.target.matches('.campo-valor')) tratarDigitacaoDeValor(evento.target, acoes, local);
  });
  container.addEventListener('change', (evento) => {
    const campo = evento.target;
    if (campo.matches('.campo-valor')) reformatarValor(campo, local);
    if (campo.matches('.campo-descricao')) acoes.aoAlterarDescricao(idDaLinha(campo), campo.value);
    if (campo.matches('.campo-pago')) acoes.aoMarcarPagamento(idDaLinha(campo), campo.checked);
  });
  container.addEventListener('click', (evento) => {
    const botao = evento.target.closest('button[data-acao]');
    if (!botao) return;
    const acoesDosBotoes = {
      editar: () => acoes.aoEditar(idDaLinha(botao)),
      excluir: () => acoes.aoExcluir(idDaLinha(botao)),
      categorizar: () => acoes.aoCategorizar(idDaLinha(botao)),
      'trocar-fonte': () => acoes.aoTrocarFonte(idDaLinha(botao)),
      adicionar: () => acoes.aoAdicionar(botao.dataset.tipo, intervaloDoBotao(botao)),
      'alternar-grupo': () => acoes.aoAlternarGrupo(botao.dataset.tipo, alternarGrupo(botao)),
      'trocar-periodo': () => acoes.aoTrocarPeriodo(botao.dataset.periodo),
    };
    acoesDosBotoes[botao.dataset.acao]?.();
  });

  /** @param {{ modo: string, ano: number, mes: number, lancamentos: object[], periodoAtivo: string,
   *           gruposFechados?: string[] }} dados
   *   gruposFechados: tipos de lançamento com a lista escondida */
  function renderizar({ modo, ano, mes, lancamentos, periodoAtivo, gruposFechados = [] }) {
    const { t } = local;
    periodosExibidos = periodosDoMes(modo, ano, mes);
    periodoAberto = periodosExibidos.find(({ periodo }) => periodo === periodoAtivo) ?? periodosExibidos[0];
    const temVariosPeriodos = periodosExibidos.length > 1;
    const doPeriodo = lancamentosDoIntervalo(lancamentos, periodoAberto);
    lembrarSemValor(`${ano}-${mes}-${periodoAberto.periodo}`, doPeriodo);
    container.innerHTML = `
      ${abasDasQuinzenas({
        periodos: periodosExibidos.map(({ periodo }) => periodo),
        aberto: periodoAberto.periodo,
        detalheDe: (periodo) => `${t('mes.saldo')} <strong data-total="${periodo}-saldo"></strong>`,
      }, t)}
      ${cartaoDoPeriodo(periodoAberto, doPeriodo, {
        comRodape: temVariosPeriodos, semValorAberto: semValor.aberto, gruposFechados,
      }, local)}
      ${cartaoDoSaldoPorFonte(totalizarPorFonte(doPeriodo), local, { aberto: saldoPorFonteEstaAberto(container) })}`;
    atualizarTotais(lancamentos);
  }

  /**
   * Num período recém-aberto, "Sem valor" começa recolhido, a não ser que nada tenha valor: quem está preenchendo o mês
   * não pode ver as linhas sumirem no meio do caminho. Depois, vale o que a pessoa deixou.
   */
  function lembrarSemValor(periodo, lancamentosDoPeriodo) {
    if (semValor.periodo !== periodo) {
      const nadaTemValor = (tipo) => !lancamentosDoPeriodo.some((lancamento) => lancamento.tipo === tipo && temValor(lancamento));
      semValor = { periodo, aberto: { [TIPO.RECEITA]: nadaTemValor(TIPO.RECEITA), [TIPO.DESPESA]: nadaTemValor(TIPO.DESPESA) } };
      return;
    }
    for (const recolhidos of container.querySelectorAll('.sem-valor')) {
      semValor.aberto[recolhidos.dataset.tipo] = recolhidos.hasAttribute('open');
    }
  }

  function atualizarTotais(lancamentos) {
    const saldosPorFonte = totalizarPorFonte(lancamentosDoIntervalo(lancamentos, periodoAberto));
    atualizarSaldoPorFonte(container, saldosPorFonte, local);
    escreverGastoDeCadaFonte(saldosPorFonte);
    for (const intervalo of periodosExibidos) {
      exibirTotais(intervalo.periodo, totalizar(lancamentosDoIntervalo(lancamentos, intervalo)));
    }
  }

  /** Como no total de Gastos, o que foi guardado não entra: a soma das fontes é o gasto do período. */
  function escreverGastoDeCadaFonte(saldosPorFonte) {
    const gastoPorFonte = new Map(saldosPorFonte.map(({ fonte, gasto }) => [fonte, gasto]));
    for (const elemento of container.querySelectorAll('[data-gasto-da-fonte]')) {
      elemento.textContent = local.formatarMoeda(gastoPorFonte.get(elemento.dataset.gastoDaFonte) ?? 0);
    }
  }

  function exibirTotais(prefixo, { recebido, gasto, guardado, saldo }) {
    escreverTotal(`${prefixo}-recebido`, recebido);
    escreverTotal(`${prefixo}-gasto`, gasto);
    escreverTotal(`${prefixo}-guardado`, guardado);
    marcarNegativo(escreverTotal(`${prefixo}-saldo`, saldo), saldo);
  }

  function marcarNegativo(elementos, centavos) {
    for (const elemento of elementos) elemento.classList.toggle('valor--negativo', centavos < 0);
  }

  /** A mesma chave pode aparecer na aba e no rodapé; o período oculto não tem rodapé. */
  function escreverTotal(chave, centavos) {
    const elementos = container.querySelectorAll(`[data-total="${chave}"]`);
    for (const elemento of elementos) elemento.textContent = local.formatarMoeda(centavos);
    return elementos;
  }

  return { renderizar, atualizarTotais };
}

function tratarDigitacaoDeValor(campo, acoes, local) {
  try {
    const centavos = local.converterParaCentavos(campo.value);
    campo.removeAttribute('aria-invalid');
    acoes.aoAlterarValor(idDaLinha(campo), centavos);
  } catch (erro) {
    if (!(erro instanceof ErroValorInvalido)) throw erro;
    campo.setAttribute('aria-invalid', 'true');
  }
}

function reformatarValor(campo, local) {
  if (campo.getAttribute('aria-invalid') === 'true') return;
  campo.value = local.formatarParaEdicao(local.converterParaCentavos(campo.value));
}

function idDaLinha(elemento) {
  return elemento.closest('[data-id]').dataset.id;
}

/** @returns {boolean} se a lista ficou aberta */
function alternarGrupo(botao) {
  const aberto = botao.getAttribute('aria-expanded') !== 'true';
  botao.setAttribute('aria-expanded', String(aberto));
  botao.closest('.grupo').querySelector(`#lista-${botao.dataset.tipo}`).hidden = !aberto;
  return aberto;
}

function intervaloDoBotao(botao) {
  return { primeiroDia: Number(botao.dataset.primeiroDia), ultimoDia: Number(botao.dataset.ultimoDia) };
}

function blocoDeTotal(rotulo, chave) {
  return `<div class="total"><span class="total__rotulo">${rotulo}</span>
          <strong class="total__valor" data-total="${chave}"></strong></div>`;
}

function cartaoDoPeriodo(intervalo, doPeriodo, { comRodape, semValorAberto, gruposFechados }, local) {
  const { t } = local;
  const { periodo, primeiroDia, ultimoDia } = intervalo;
  const titulo = t(TITULO_DO_PERIODO[periodo]);
  const grupo = (tipo) => grupoDeLancamentos(tipo, intervalo, doPeriodo.filter((lancamento) => lancamento.tipo === tipo),
    { semValorAberto, fechado: gruposFechados.includes(tipo) }, local);
  return `
    <section class="quinzena" aria-label="${titulo}">
      <header class="quinzena__cabecalho">
        <h3>${titulo}</h3><span class="quinzena__periodo">${t('mes.dias', { inicio: primeiroDia, fim: ultimoDia })}</span>
      </header>
      ${grupo(TIPO.RECEITA)}
      ${grupo(TIPO.DESPESA)}
      ${comRodape ? `
      <footer class="quinzena__rodape">
        ${blocoDeTotal(t('mes.recebido'), `${periodo}-recebido`)}
        ${blocoDeTotal(t('mes.gasto'), `${periodo}-gasto`)}
        ${blocoDeTotal(t('mes.guardado'), `${periodo}-guardado`)}
        ${blocoDeTotal(t('mes.saldo'), `${periodo}-saldo`)}
      </footer>` : ''}
    </section>`;
}

function grupoDeLancamentos(tipo, { periodo, primeiroDia, ultimoDia }, itens, { semValorAberto, fechado }, local) {
  const { t } = local;
  const comValor = itens.filter(temValor);
  const aMostra = comValor.length > 0 ? comValor : itens;
  const recolhidos = comValor.length > 0 ? itens.filter((item) => !temValor(item)) : [];
  const textos = TEXTOS_DO_GRUPO[tipo];
  return `
    <div class="grupo grupo--${tipo}">
      <div class="grupo__cabecalho">
        <h4><button type="button" class="grupo__alternar" data-acao="alternar-grupo" data-tipo="${tipo}"
                    aria-expanded="${!fechado}" aria-controls="lista-${tipo}">
          <span>${t(textos.titulo)}</span>${ICONE.descer}
          <strong class="grupo__total" data-total="${periodo}-${textos.total}"></strong></button></h4>
        <button class="botao-adicionar" data-acao="adicionar" data-tipo="${tipo}"
                data-primeiro-dia="${primeiroDia}" data-ultimo-dia="${ultimoDia}"
                aria-label="${t(textos.botao)}" title="${t(textos.botao)}">${ICONE.mais}</button>
      </div>
      <div id="lista-${tipo}" ${fechado ? 'hidden' : ''}>
      ${tipo === TIPO.DESPESA && temVariasFontes() && itens.length > 0 ? listasPorFonte(aMostra, local) : `
      <ul class="lista-lancamentos">
        ${itens.length === 0 ? `<li class="lista-vazia">${t('mes.nenhumLancamento')}</li>` : ''}
        ${linhas(aMostra, local)}
      </ul>`}
      ${recolhidos.length === 0 ? '' : `
      <details class="sem-valor" data-tipo="${tipo}" ${semValorAberto[tipo] ? 'open' : ''}>
        <summary>${t('mes.semValor', { n: recolhidos.length })}</summary>
        <ul class="lista-lancamentos">${linhas(recolhidos, local)}</ul>
      </details>`}
      </div>
    </div>`;
}

/** Os gastos separados pela fonte que paga, na ordem do cadastro; fonte que não paga nada no período não aparece. */
function listasPorFonte(gastos, local) {
  return fontesEmUso().map(({ id }) => {
    const daFonte = gastos.filter((gasto) => fonteDoLancamento(gasto) === id);
    if (daFonte.length === 0) return '';
    const nome = escaparHtml(nomeDaFonte(local, id));
    return `
      <section class="gastos-da-fonte" aria-label="${nome}">
        <h5 class="gastos-da-fonte__topo">${ICONE.carteira}<span>${nome}</span><strong data-gasto-da-fonte="${escaparHtml(id)}"></strong></h5>
        <ul class="lista-lancamentos">${linhas(daFonte, local)}</ul>
      </section>`;
  }).join('');
}

const temValor = ({ valorCentavos }) => valorCentavos > 0;

const linhas = (lancamentos, local) => lancamentos.map((lancamento) => linhaDoLancamento(lancamento, local)).join('');

function linhaDoLancamento(lancamento, { t, formatarParaEdicao, valoresEstaoOcultos }) {
  const { id, descricao, valorCentavos, dia, pago, categoria } = lancamento;
  const nome = escaparHtml(descricao);
  const travado = estaPago(lancamento) ? 'disabled' : '';
  const valor = valoresEstaoOcultos() ? `value="${VALOR_OCULTO}" readonly` : `value="${formatarParaEdicao(valorCentavos)}"`;
  const marcador = ehGasto(lancamento)
    ? `<input type="checkbox" class="campo-pago" aria-label="${t('lancamento.pago', { descricao: nome })}" ${pago ? 'checked' : ''}>`
    : '<span class="lancamento__marcador" aria-hidden="true"></span>';
  return `
    <li class="lancamento ${estaPago(lancamento) ? 'lancamento--pago' : ''}" data-id="${escaparHtml(id)}">
      ${marcador}
      <input class="campo-descricao" value="${nome}" aria-label="${t('lancamento.descricao')}" enterkeyhint="done" ${travado}>
      <span class="lancamento__dia">${botaoDeEditar(nome, dia, travado, t)}${marcaDeRepeticao(lancamento, t)}${ehGasto(lancamento) ? etiquetaDaCategoria(nome, categoria, t) : ''}${temVariasFontes() ? etiquetaDaFonte(nome, lancamento, t) : ''}</span>
      <input class="campo-valor" ${valor} inputmode="decimal"
             aria-label="${t('lancamento.valorDe', { descricao: nome })}" enterkeyhint="done" ${travado}>
      <button class="botao-icone botao-excluir" data-acao="excluir"
              aria-label="${t('lancamento.excluirItem', { descricao: nome })}" ${travado}>${ICONE.excluir}</button>
    </li>`;
}

/** O dia, com um lápis: abre todos os campos do lançamento. */
function botaoDeEditar(nome, dia, travado, t) {
  return `
    <button type="button" class="lancamento__editar" data-acao="editar" ${travado}
            aria-label="${t('lancamento.editar', { descricao: nome, dia })}">${ICONE.editar}<span>${t('lancamento.dia', { dia })}</span></button>`;
}

/** Conta que se repete todo mês: uma marca pequena ao lado do dia (a parcela já diz "(2/10)" na descrição). */
function marcaDeRepeticao({ recorrencia }, t) {
  return recorrencia ? ` <span class="marca-repeticao">${t('lancamento.recorrente')}</span>` : '';
}

/** Categoria que saiu do cadastro aparece como "Sem categoria". */
function etiquetaDaCategoria(nomeDoGasto, categoria, t) {
  const nomeDaEtiqueta = escaparHtml(nomeDaCategoria({ t }, categoria));
  return `
    <button type="button" class="etiqueta-categoria ${ehCategoriaConhecida(categoria) ? '' : 'etiqueta-categoria--vazia'}" data-acao="categorizar"
            aria-label="${t('categoria.trocar', { descricao: nomeDoGasto, categoria: nomeDaEtiqueta })}"><span>${nomeDaEtiqueta}</span></button>`;
}

function etiquetaDaFonte(nomeDoLancamento, lancamento, t) {
  const fonte = escaparHtml(nomeDaFonte({ t }, fonteDoLancamento(lancamento)));
  return `
    <button type="button" class="etiqueta-categoria etiqueta-fonte" data-acao="trocar-fonte"
            aria-label="${t('fontes.trocar', { descricao: nomeDoLancamento, fonte })}">${ICONE.carteira}<span>${fonte}</span></button>`;
}

function ehGasto(lancamento) {
  return lancamento.tipo === TIPO.DESPESA;
}

function estaPago(lancamento) {
  return ehGasto(lancamento) && lancamento.pago;
}
