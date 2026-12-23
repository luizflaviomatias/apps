import { ehCategoriaConhecida } from '../dominio/categorias.js';
import { ErroValorInvalido } from '../dominio/dinheiro.js';
import { fonteDoLancamento, temVariasFontes } from '../dominio/fontes.js';
import {
  PERIODO, TIPO, lancamentosDoIntervalo, periodosDoMes, totalizar,
} from '../dominio/orcamento.js';
import { totalizarPorFonte } from '../dominio/saldoPorFonte.js';
import { VALOR_OCULTO } from '../i18n/localizacao.js';
import { escaparHtml } from './formatacao.js';
import { ICONE } from './icones.js';
import { nomeDaCategoria } from './nomesDasCategorias.js';
import { nomeDaFonte } from './nomesDasFontes.js';
import { atualizarSaldoPorFonte, cartaoDoSaldoPorFonte, saldoPorFonteEstaAberto } from './saldoPorFonte.js';

const CHAVE_DO_TITULO = {
  [PERIODO.PRIMEIRA]: 'mes.quinzena.primeira',
  [PERIODO.SEGUNDA]: 'mes.quinzena.segunda',
  [PERIODO.MES_INTEIRO]: 'mes.mesInteiro',
};

const TEXTOS_DO_GRUPO = {
  [TIPO.RECEITA]: { titulo: 'mes.recebimentos', botao: 'mes.adicionarRecebimento' },
  [TIPO.DESPESA]: { titulo: 'mes.gastos', botao: 'mes.adicionarGasto' },
};

/**
 * Lançamentos do mês: no modo quinzenal, a 1ª e a 2ª quinzena em abas; no mensal, o mês inteiro num cartão só.
 * Ao digitar um valor, só os totais são redesenhados — o campo em edição mantém o foco.
 * Gasto marcado como pago fica riscado e travado até ser desmarcado.
 * Cada gasto tem a etiqueta da categoria; ao tocar nela, `aoCategorizar` abre a troca.
 * Com mais de uma fonte de recebimento no cadastro, cada lançamento mostra a sua (`aoTrocarFonte` abre a troca) e o
 * resumo do mês ganha o saldo por fonte.
 * Com os valores ocultos, o campo de valor mostra a máscara e não aceita digitação.
 * Totais: o que entrou, o que foi gasto, o que foi guardado (reserva, poupança: não é gasto) e o que sobrou.
 * No modo quinzenal, a sobra da 1ª quinzena entra no saldo da 2ª. A sobra dos meses anteriores do ano
 * (`sobraAnterior`) aparece no resumo do mês, com o saldo acumulado.
 */
export function criarGradeDoMes(container, { local, ...acoes }) {
  let periodosExibidos = [];
  let sobraDosMesesAnteriores = 0;
  let sobraDeCadaFonte = {};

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
      excluir: () => acoes.aoExcluir(idDaLinha(botao)),
      categorizar: () => acoes.aoCategorizar(idDaLinha(botao)),
      'trocar-fonte': () => acoes.aoTrocarFonte(idDaLinha(botao)),
      adicionar: () => acoes.aoAdicionar(botao.dataset.tipo, intervaloDoBotao(botao)),
      'trocar-periodo': () => acoes.aoTrocarPeriodo(botao.dataset.periodo),
    };
    acoesDosBotoes[botao.dataset.acao]?.();
  });

  /** @param {{ modo: string, ano: number, mes: number, lancamentos: object[], periodoAtivo: string, sobraAnterior?: number,
   *           sobraAnteriorPorFonte?: Record<string, number> }} dados */
  function renderizar({ modo, ano, mes, lancamentos, periodoAtivo, sobraAnterior = 0, sobraAnteriorPorFonte = {} }) {
    const { t } = local;
    sobraDosMesesAnteriores = sobraAnterior;
    sobraDeCadaFonte = sobraAnteriorPorFonte;
    periodosExibidos = periodosDoMes(modo, ano, mes);
    const periodoAberto = periodosExibidos.find(({ periodo }) => periodo === periodoAtivo) ?? periodosExibidos[0];
    const temVariosPeriodos = periodosExibidos.length > 1;
    container.innerHTML = `
      ${temVariosPeriodos ? abasDosPeriodos(periodosExibidos, periodoAberto.periodo, t) : ''}
      ${cartaoDoPeriodo(periodoAberto, lancamentos, { comRodape: temVariosPeriodos }, local)}
      <section class="resumo-mes" aria-label="${t('mes.resumo')}">
        ${blocoDeTotal(t('mes.recebidoNoMes'), 'mes-recebido')}
        ${blocoDeTotal(t('mes.gastoNoMes'), 'mes-gasto')}
        ${blocoDeTotal(t('mes.guardadoNoMes'), 'mes-guardado')}
        ${blocoDeTotal(t('mes.saldoDoMes'), 'mes-saldo')}
        ${sobraAnterior === 0 ? '' : `
        <div class="resumo-mes__acumulado">
          ${blocoDeTotal(t(sobraAnterior > 0 ? 'mes.sobraAnterior' : 'mes.faltaAnterior'), 'mes-anterior')}
          ${blocoDeTotal(t('mes.saldoAcumulado'), 'mes-acumulado')}
        </div>`}
      </section>
      ${cartaoDoSaldoPorFonte(saldosPorFonte(lancamentos), local, { aberto: saldoPorFonteEstaAberto(container) })}`;
    atualizarTotais(lancamentos);
  }

  function atualizarTotais(lancamentos) {
    const doMes = totalizar(lancamentos);
    exibirTotais('mes', doMes);
    escreverTotal('mes-anterior', sobraDosMesesAnteriores);
    marcarNegativo(escreverTotal('mes-acumulado', sobraDosMesesAnteriores + doMes.saldo), sobraDosMesesAnteriores + doMes.saldo);
    atualizarSaldoPorFonte(container, saldosPorFonte(lancamentos), local);
    let sobraDoPeriodoAnterior = 0;
    for (const intervalo of periodosExibidos) {
      const doPeriodo = totalizar(lancamentosDoIntervalo(lancamentos, intervalo));
      escreverTotal(`${intervalo.periodo}-sobra`, sobraDoPeriodoAnterior);
      exibirTotais(intervalo.periodo, { ...doPeriodo, saldo: doPeriodo.saldo + sobraDoPeriodoAnterior });
      sobraDoPeriodoAnterior += doPeriodo.saldo;
    }
  }

  function saldosPorFonte(lancamentos) {
    return totalizarPorFonte(lancamentos).map((saldo) => ({ ...saldo, anterior: sobraDeCadaFonte[saldo.fonte] ?? 0 }));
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

function intervaloDoBotao(botao) {
  return { primeiroDia: Number(botao.dataset.primeiroDia), ultimoDia: Number(botao.dataset.ultimoDia) };
}

function blocoDeTotal(rotulo, chave) {
  return `<div class="total"><span class="total__rotulo">${rotulo}</span>
          <strong class="total__valor" data-total="${chave}"></strong></div>`;
}

function abasDosPeriodos(periodos, periodoAtivo, t) {
  return `
    <div class="abas-quinzena" role="tablist" aria-label="${t('mes.quinzenas')}">
      ${periodos.map(({ periodo }) => `
        <button class="aba-quinzena" role="tab" aria-selected="${periodo === periodoAtivo}"
                data-acao="trocar-periodo" data-periodo="${periodo}">
          <span class="aba-quinzena__titulo">${t(CHAVE_DO_TITULO[periodo])}</span>
          <span class="aba-quinzena__saldo">${t('mes.saldo')} <strong data-total="${periodo}-saldo"></strong></span>
        </button>`).join('')}
    </div>`;
}

function cartaoDoPeriodo(intervalo, lancamentos, { comRodape }, local) {
  const { t } = local;
  const { periodo, primeiroDia, ultimoDia } = intervalo;
  const titulo = t(CHAVE_DO_TITULO[periodo]);
  const doPeriodo = lancamentosDoIntervalo(lancamentos, intervalo);
  const doTipo = (tipo) => doPeriodo.filter((lancamento) => lancamento.tipo === tipo);
  return `
    <section class="quinzena" aria-label="${titulo}">
      <header class="quinzena__cabecalho">
        <h3>${titulo}</h3><span class="quinzena__periodo">${t('mes.dias', { inicio: primeiroDia, fim: ultimoDia })}</span>
      </header>
      ${grupoDeLancamentos(TIPO.RECEITA, intervalo, doTipo(TIPO.RECEITA), local)}
      ${grupoDeLancamentos(TIPO.DESPESA, intervalo, doTipo(TIPO.DESPESA), local)}
      ${comRodape ? `
      <footer class="quinzena__rodape">
        ${periodo === PERIODO.SEGUNDA ? blocoDeTotal(t('mes.sobraDaPrimeira'), `${periodo}-sobra`) : ''}
        ${blocoDeTotal(t('mes.recebido'), `${periodo}-recebido`)}
        ${blocoDeTotal(t('mes.gasto'), `${periodo}-gasto`)}
        ${blocoDeTotal(t('mes.guardado'), `${periodo}-guardado`)}
        ${blocoDeTotal(t(periodo === PERIODO.SEGUNDA ? 'mes.saldoComSobra' : 'mes.saldo'), `${periodo}-saldo`)}
      </footer>` : ''}
    </section>`;
}

function grupoDeLancamentos(tipo, { primeiroDia, ultimoDia }, itens, local) {
  const { t } = local;
  const textos = TEXTOS_DO_GRUPO[tipo];
  return `
    <div class="grupo grupo--${tipo}">
      <div class="grupo__cabecalho">
        <h4>${t(textos.titulo)}</h4>
        <button class="botao-adicionar" data-acao="adicionar" data-tipo="${tipo}"
                data-primeiro-dia="${primeiroDia}" data-ultimo-dia="${ultimoDia}"
                aria-label="${t(textos.botao)}" title="${t(textos.botao)}">${ICONE.mais}</button>
      </div>
      <ul class="lista-lancamentos">
        ${itens.length === 0 ? `<li class="lista-vazia">${t('mes.nenhumLancamento')}</li>` : ''}
        ${itens.map((lancamento) => linhaDoLancamento(lancamento, local)).join('')}
      </ul>
    </div>`;
}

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
      <span class="lancamento__dia">${t('lancamento.dia', { dia })}${marcaDeRepeticao(lancamento, t)}${ehGasto(lancamento) ? etiquetaDaCategoria(nome, categoria, t) : ''}${temVariasFontes() ? etiquetaDaFonte(nome, lancamento, t) : ''}</span>
      <input class="campo-valor" ${valor} inputmode="decimal"
             aria-label="${t('lancamento.valorDe', { descricao: nome })}" enterkeyhint="done" ${travado}>
      <button class="botao-icone botao-excluir" data-acao="excluir"
              aria-label="${t('lancamento.excluirItem', { descricao: nome })}" ${travado}>${ICONE.excluir}</button>
    </li>`;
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
