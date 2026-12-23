// Planejamento: teto por categoria, reserva de emergência, objetivos, dívidas e a regra 50/30/20.
// Funções puras: recebem dados, devolvem dados novos. Valores sempre em centavos inteiros.
import { GRUPO, ehCategoriaConhecida, gruposDeCategorias } from './categorias.js';
import { QUINZENA, TIPO, TIPO_DE_PLANO, chaveDoMes, quinzenaDoDia } from './orcamento.js';

export const FORMATO_DO_PLANEJAMENTO = 1;

/** A partir de quanto do teto a pessoa recebe o aviso, e quando ele estourou. */
export const AVISO_DO_TETO_PERCENTUAL = 80;
const TETO_ESTOURADO_PERCENTUAL = 100;

export const SITUACAO_DO_TETO = Object.freeze({ TRANQUILO: 'tranquilo', PERTO: 'perto', ESTOUROU: 'estourou' });

/** Quantos meses do básico para viver a reserva de emergência deve cobrir (o comum é de 3 a 6). */
export const MESES_DA_RESERVA = Object.freeze([3, 4, 5, 6]);
const MESES_DA_RESERVA_PADRAO = 6;

/** Referência da regra 50/30/20: quanto da renda vai para cada grupo. */
export const REFERENCIA_50_30_20 = Object.freeze({ [GRUPO.BASICO]: 50, [GRUPO.DIA_A_DIA]: 30, [GRUPO.FUTURO]: 20 });
/** Diferença, em pontos percentuais, que ainda conta como "dentro" da referência. */
const FOLGA_DA_REFERENCIA = 5;

export const TIPO_DE_DIVIDA = Object.freeze({
  CARTAO_ROTATIVO: 'cartaoRotativo',
  CHEQUE_ESPECIAL: 'chequeEspecial',
  EMPRESTIMO: 'emprestimo',
  FINANCIAMENTO: 'financiamento',
  OUTRA: 'outra',
});
/** Juros acima disto (ao mês) já são caros: valem um alerta mesmo fora do rotativo e do cheque especial. */
const JUROS_CAROS_AO_MES = 5;
const TIPOS_SEMPRE_CAROS = [TIPO_DE_DIVIDA.CARTAO_ROTATIVO, TIPO_DE_DIVIDA.CHEQUE_ESPECIAL];
export const MAIOR_PRAZO_EM_MESES = 1200;
const MAIOR_DIA_DO_MES = 31;

export function planejamentoVazio() {
  return {
    formato: FORMATO_DO_PLANEJAMENTO,
    tetos: {},
    reserva: { saldoCentavos: 0, mesesDeMeta: MESES_DA_RESERVA_PADRAO },
    objetivos: [],
    dividas: [],
  };
}

/**
 * Lê o planejamento salvo, descartando o que estiver estragado ou for de uma versão desconhecida:
 * um item ruim não apaga os outros.
 */
export function normalizarPlanejamento(salvo) {
  const vazio = planejamentoVazio();
  if (!ehObjeto(salvo)) return vazio;
  return {
    formato: FORMATO_DO_PLANEJAMENTO,
    tetos: normalizarTetos(salvo.tetos),
    reserva: {
      saldoCentavos: centavosOuZero(salvo.reserva?.saldoCentavos),
      mesesDeMeta: MESES_DA_RESERVA.includes(salvo.reserva?.mesesDeMeta) ? salvo.reserva.mesesDeMeta : MESES_DA_RESERVA_PADRAO,
      ...(ehAgendaDaReservaValida(salvo.reserva?.agenda) ? { agenda: salvo.reserva.agenda } : {}),
    },
    objetivos: Array.isArray(salvo.objetivos) ? salvo.objetivos.map(semAgendaEstragada).filter(ehObjetivoValido) : [],
    dividas: Array.isArray(salvo.dividas) ? salvo.dividas.map(semAgendaEstragada).filter(ehDividaValida) : [],
  };
}

function normalizarTetos(tetos) {
  if (!ehObjeto(tetos)) return {};
  return Object.fromEntries(Object.entries(tetos)
    .filter(([categoria, centavos]) => ehCategoriaConhecida(categoria) && ehCentavos(centavos) && centavos > 0));
}

// ── Agenda: quando o plano entra nos meses ──────────────────────────────────
/**
 * Dívidas, objetivos e reserva com `agenda` são lançados nos meses (ver lancamentosDoPlano.js); sem ela, ficam só anotados,
 * como os cadastrados até a 3.19.0. `pulados` são os meses ("2027-03") em que a pessoa excluiu o lançamento.
 * Com `segundoDia`, o valor do mês se divide entre as quinzenas: metade no `dia` (até 15), metade no `segundoDia`;
 * aí cada metade é pulada separadamente ("2027-03/1" e "2027-03/2").
 * Na reserva, a agenda diz também quanto guardar por mês (`porMesCentavos`).
 * Editar o plano mantém os meses pulados, menos o do novo início: quem escolhe começar nele quer o lançamento lá.
 * @param {{ dia: number, segundoDia?: number, inicio: { ano: number, mes: number }, porMesCentavos?: number }} dados
 * @param {{ pulados: string[] }} [anterior]
 */
export function criarAgenda({ dia, segundoDia, inicio, porMesCentavos }, anterior) {
  const agenda = {
    dia,
    ...(segundoDia !== undefined ? { segundoDia } : {}),
    inicio: { ano: inicio.ano, mes: inicio.mes },
    pulados: (anterior?.pulados ?? []).filter((pulado) => !pulado.startsWith(chaveDoMes(inicio))),
    ...(porMesCentavos !== undefined ? { porMesCentavos } : {}),
  };
  if (!ehAgendaValida(agenda)) throw new ErroPlanejamentoInvalido(`agenda ${JSON.stringify(agenda)}`);
  return agenda;
}

/** Agenda ilegível não leva o plano junto: ele volta a ficar só anotado. */
function semAgendaEstragada(plano) {
  if (!ehObjeto(plano) || plano.agenda === undefined || ehAgendaValida(plano.agenda)) return plano;
  const { agenda, ...semAgenda } = plano;
  return semAgenda;
}

function ehAgendaValida(agenda) {
  return ehObjeto(agenda) && ehDiaDoMes(agenda.dia)
    && (agenda.segundoDia === undefined || saoUmDeCadaQuinzena(agenda.dia, agenda.segundoDia))
    && ehMes(agenda.inicio) && Array.isArray(agenda.pulados) && agenda.pulados.every((mes) => typeof mes === 'string');
}

function ehDiaDoMes(dia) {
  return Number.isInteger(dia) && dia >= 1 && dia <= MAIOR_DIA_DO_MES;
}

function saoUmDeCadaQuinzena(dia, segundoDia) {
  return ehDiaDoMes(segundoDia) && quinzenaDoDia(dia) === QUINZENA.PRIMEIRA && quinzenaDoDia(segundoDia) === QUINZENA.SEGUNDA;
}

function ehAgendaDaReservaValida(agenda) {
  return ehAgendaValida(agenda) && ehCentavos(agenda.porMesCentavos) && agenda.porMesCentavos > 0;
}

// ── Teto por categoria ──────────────────────────────────────────────────────
/** Troca o teto de uma categoria; zero tira o teto. */
export function definirTeto(planejamento, categoria, centavos) {
  if (!ehCategoriaConhecida(categoria)) throw new ErroPlanejamentoInvalido(`categoria "${categoria}"`);
  if (!ehCentavos(centavos)) throw new ErroPlanejamentoInvalido(`teto ${centavos}`);
  const tetos = { ...planejamento.tetos };
  if (centavos === 0) delete tetos[categoria];
  else tetos[categoria] = centavos;
  return { ...planejamento, tetos };
}

/** Tira o teto de uma categoria, esteja ela no cadastro ou não (usado ao excluir a categoria). */
export function removerTeto(planejamento, categoria) {
  if (!(categoria in planejamento.tetos)) return planejamento;
  const tetos = { ...planejamento.tetos };
  delete tetos[categoria];
  return { ...planejamento, tetos };
}

/**
 * Cada categoria com teto, quanto já foi para ela no mês e a situação: tranquila, perto do teto (80%) ou estourada.
 * Ordem: as mais perto do teto primeiro.
 */
export function avaliarTetos(tetos, lancamentosDoMes) {
  return Object.entries(tetos)
    .filter(([categoria]) => ehCategoriaConhecida(categoria))
    .map(([categoria, tetoCentavos]) => {
      const gastoCentavos = lancamentosDoMes
        .filter((lancamento) => lancamento.tipo === TIPO.DESPESA && lancamento.categoria === categoria)
        .reduce((soma, { valorCentavos }) => soma + valorCentavos, 0);
      const percentual = Math.round((gastoCentavos / tetoCentavos) * 100);
      return { categoria, tetoCentavos, gastoCentavos, percentual, situacao: situacaoDoTeto(percentual) };
    })
    .sort((a, b) => b.percentual - a.percentual);
}

function situacaoDoTeto(percentual) {
  if (percentual >= TETO_ESTOURADO_PERCENTUAL) return SITUACAO_DO_TETO.ESTOUROU;
  return percentual >= AVISO_DO_TETO_PERCENTUAL ? SITUACAO_DO_TETO.PERTO : SITUACAO_DO_TETO.TRANQUILO;
}

/** Só as categorias que pedem atenção: chegaram a 80% do teto ou passaram dele. */
export function tetosEmAlerta(tetos, lancamentosDoMes) {
  return avaliarTetos(tetos, lancamentosDoMes).filter(({ situacao }) => situacao !== SITUACAO_DO_TETO.TRANQUILO);
}

// ── Reserva de emergência ───────────────────────────────────────────────────
const categoriasDoBasico = () => gruposDeCategorias().find(({ grupo }) => grupo === GRUPO.BASICO).categorias;

/**
 * Quanto custa, por mês, o básico para viver: média dos meses que têm gasto nesse grupo.
 * @param {Array<Array>} listasDeMeses lançamentos de cada mês considerado
 */
export function custoMensalDoBasico(listasDeMeses) {
  const doBasico = categoriasDoBasico();
  const totais = listasDeMeses
    .map((lancamentos) => lancamentos
      .filter((lancamento) => lancamento.tipo === TIPO.DESPESA && doBasico.includes(lancamento.categoria))
      .reduce((soma, { valorCentavos }) => soma + valorCentavos, 0))
    .filter((total) => total > 0);
  return totais.length === 0 ? 0 : Math.round(totais.reduce((soma, total) => soma + total, 0) / totais.length);
}

/** Troca só o que veio; `agenda: null` tira a reserva dos meses. */
export function alterarReserva(planejamento, {
  saldoCentavos = planejamento.reserva.saldoCentavos, mesesDeMeta = planejamento.reserva.mesesDeMeta, agenda = planejamento.reserva.agenda,
}) {
  if (!ehCentavos(saldoCentavos)) throw new ErroPlanejamentoInvalido(`saldo da reserva ${saldoCentavos}`);
  if (!MESES_DA_RESERVA.includes(mesesDeMeta)) throw new ErroPlanejamentoInvalido(`meses da reserva ${mesesDeMeta}`);
  const temAgenda = agenda !== undefined && agenda !== null;
  if (temAgenda && !ehAgendaDaReservaValida(agenda)) throw new ErroPlanejamentoInvalido(`agenda da reserva ${JSON.stringify(agenda)}`);
  return { ...planejamento, reserva: { saldoCentavos, mesesDeMeta, ...(temAgenda ? { agenda } : {}) } };
}

/**
 * A meta da reserva é cobrir `mesesDeMeta` meses do básico para viver.
 * `mesesCobertos` tem uma casa decimal; sem custo conhecido do básico, não há meta para calcular.
 */
export function situacaoDaReserva({ saldoCentavos, mesesDeMeta }, custoBasicoMensalCentavos) {
  if (custoBasicoMensalCentavos === 0) {
    return { temMeta: false, saldoCentavos, mesesDeMeta, metaCentavos: 0, faltaCentavos: 0, mesesCobertos: 0, percentual: 0 };
  }
  const metaCentavos = custoBasicoMensalCentavos * mesesDeMeta;
  return {
    temMeta: true,
    saldoCentavos,
    mesesDeMeta,
    custoBasicoMensalCentavos,
    metaCentavos,
    faltaCentavos: Math.max(0, metaCentavos - saldoCentavos),
    mesesCobertos: Math.floor((saldoCentavos / custoBasicoMensalCentavos) * 10) / 10,
    percentual: Math.min(100, Math.round((saldoCentavos / metaCentavos) * 100)),
  };
}

// ── Objetivos ───────────────────────────────────────────────────────────────
/** @param {{ id: string, nome: string, valorCentavos: number, guardadoCentavos: number, prazo: { ano: number, mes: number }, agenda?: object }} objetivo */
export function salvarObjetivo(planejamento, objetivo) {
  const limpo = { ...objetivo, nome: String(objetivo.nome ?? '').trim() };
  if (!ehObjetivoValido(limpo)) throw new ErroPlanejamentoInvalido(`objetivo ${JSON.stringify(objetivo)}`);
  const outros = planejamento.objetivos.filter(({ id }) => id !== limpo.id);
  const existia = outros.length !== planejamento.objetivos.length;
  const objetivos = existia
    ? planejamento.objetivos.map((atual) => (atual.id === limpo.id ? limpo : atual))
    : [...planejamento.objetivos, limpo];
  return { ...planejamento, objetivos };
}

export function removerObjetivo(planejamento, id) {
  return { ...planejamento, objetivos: planejamento.objetivos.filter((objetivo) => objetivo.id !== id) };
}

/**
 * Quanto guardar por mês para chegar ao valor até o prazo, contando o mês de hoje até o mês do prazo.
 * Prazo já passado: o que falta é para guardar de uma vez (um mês).
 * `guardadoNoMesCentavos`: o que já foi guardado no mês de partida, que continua fazendo parte do valor daquele mês.
 */
export function planoDoObjetivo({ valorCentavos, guardadoCentavos, prazo }, hoje, { guardadoNoMesCentavos = 0 } = {}) {
  const faltaCentavos = Math.max(0, valorCentavos - guardadoCentavos);
  const mesesRestantes = Math.max(1, (prazo.ano * 12 + prazo.mes) - (hoje.ano * 12 + hoje.mes) + 1);
  const prazoPassou = prazo.ano * 12 + prazo.mes < hoje.ano * 12 + hoje.mes;
  return {
    faltaCentavos,
    mesesRestantes: prazoPassou ? 0 : mesesRestantes,
    prazoPassou,
    concluido: faltaCentavos === 0,
    porMesCentavos: Math.ceil((faltaCentavos + guardadoNoMesCentavos) / mesesRestantes),
    percentual: valorCentavos === 0 ? 100 : Math.min(100, Math.round((guardadoCentavos / valorCentavos) * 100)),
  };
}

// ── Dívidas ─────────────────────────────────────────────────────────────────
/**
 * @param {{ id: string, nome: string, tipo: string, saldoCentavos: number, jurosAoMes: number, parcelaCentavos: number, agenda?: object }} divida
 * `jurosAoMes` em porcentagem (12,5 = 12,5% ao mês).
 */
export function salvarDivida(planejamento, divida) {
  const limpa = { ...divida, nome: String(divida.nome ?? '').trim() };
  if (!ehDividaValida(limpa)) throw new ErroPlanejamentoInvalido(`dívida ${JSON.stringify(divida)}`);
  const existia = planejamento.dividas.some(({ id }) => id === limpa.id);
  const dividas = existia
    ? planejamento.dividas.map((atual) => (atual.id === limpa.id ? limpa : atual))
    : [...planejamento.dividas, limpa];
  return { ...planejamento, dividas };
}

export function removerDivida(planejamento, id) {
  return { ...planejamento, dividas: planejamento.dividas.filter((divida) => divida.id !== id) };
}

/**
 * Painel de dívidas: total devido, juros que elas cobram por mês, a ordem para pagar (a de juro mais alto primeiro,
 * que é a que mais custa) e quais pedem alerta (rotativo do cartão, cheque especial ou juro acima de 5% ao mês).
 * `mesesParaQuitar` usa a parcela informada; sem parcela ou com parcela que não cobre nem os juros, fica undefined.
 */
export function resumirDividas(dividas) {
  const analisadas = dividas.map((divida) => {
    const jurosDoMesCentavos = jurosDoMes(divida.saldoCentavos, divida.jurosAoMes);
    return {
      ...divida,
      jurosDoMesCentavos,
      cara: TIPOS_SEMPRE_CAROS.includes(divida.tipo) || divida.jurosAoMes > JUROS_CAROS_AO_MES,
      parcelaNaoCobreOsJuros: divida.parcelaCentavos > 0 && divida.parcelaCentavos <= jurosDoMesCentavos,
      mesesParaQuitar: mesesParaQuitar(divida),
    };
  });
  const ordemParaPagar = [...analisadas]
    .filter((divida) => divida.saldoCentavos > 0)
    .sort((a, b) => b.jurosAoMes - a.jurosAoMes || a.saldoCentavos - b.saldoCentavos);
  return {
    totalCentavos: analisadas.reduce((soma, { saldoCentavos }) => soma + saldoCentavos, 0),
    jurosDoMesCentavos: analisadas.reduce((soma, { jurosDoMesCentavos }) => soma + jurosDoMesCentavos, 0),
    parcelasDoMesCentavos: analisadas.reduce((soma, { parcelaCentavos }) => soma + parcelaCentavos, 0),
    ordemParaPagar,
    pagarPrimeiro: ordemParaPagar[0],
    emAlerta: analisadas.filter((divida) => divida.cara && divida.saldoCentavos > 0),
  };
}

/** @param {number} taxaAoMes em porcentagem */
export function jurosDoMes(saldoCentavos, taxaAoMes) {
  return Math.round(saldoCentavos * (taxaAoMes / 100));
}

/** Prazo da tabela Price: n = −ln(1 − i·S/P) / ln(1 + i). */
function mesesParaQuitar({ saldoCentavos, jurosAoMes, parcelaCentavos }) {
  if (saldoCentavos === 0) return 0;
  if (parcelaCentavos <= 0) return undefined;
  const taxa = jurosAoMes / 100;
  if (taxa === 0) return Math.ceil(saldoCentavos / parcelaCentavos);
  const proporcao = (taxa * saldoCentavos) / parcelaCentavos;
  if (proporcao >= 1) return undefined;
  const meses = Math.ceil(-Math.log(1 - proporcao) / Math.log(1 + taxa));
  return meses > MAIOR_PRAZO_EM_MESES ? undefined : meses;
}

// ── Regra 50/30/20 ──────────────────────────────────────────────────────────
/**
 * Compara a divisão da renda da pessoa com a referência 50/30/20: o básico para viver (50%),
 * o dia a dia e lazer (30%) e o futuro e as dívidas (20%). Os três grupos do app já são esses.
 * Sem recebimento no período, a base é o total que saiu (e `semRenda` avisa).
 * @param {ReturnType<import('./gastosPorCategoria.js').resumirGastosPorCategoria>} resumo
 */
export function compararCom503020(resumo, recebidoCentavos) {
  const semRenda = recebidoCentavos === 0;
  const base = semRenda ? resumo.totalCentavos : recebidoCentavos;
  const grupos = resumo.grupos.map(({ grupo, totalCentavos }) => {
    const percentualDaRenda = base === 0 ? 0 : Math.round((totalCentavos / base) * 100);
    const referencia = REFERENCIA_50_30_20[grupo];
    return { grupo, totalCentavos, percentualDaRenda, referencia, avaliacao: avaliarGrupo(grupo, percentualDaRenda, referencia) };
  });
  return {
    semRenda,
    baseCentavos: base,
    grupos,
    semCategoriaCentavos: resumo.semCategoriaCentavos,
    semCategoriaPercentual: base === 0 ? 0 : Math.round((resumo.semCategoriaCentavos / base) * 100),
  };
}

/** No futuro, passar da referência é bom; no básico e no dia a dia, é o que pede atenção. */
function avaliarGrupo(grupo, percentual, referencia) {
  if (Math.abs(percentual - referencia) <= FOLGA_DA_REFERENCIA) return 'dentro';
  if (grupo === GRUPO.FUTURO) return percentual > referencia ? 'melhor' : 'abaixo';
  return percentual > referencia ? 'acima' : 'melhor';
}

// ── Apoio ───────────────────────────────────────────────────────────────────
export class ErroPlanejamentoInvalido extends Error {
  constructor(motivo) {
    super(`Planejamento inválido: ${motivo}`);
    this.name = 'ErroPlanejamentoInvalido';
  }
}

function ehObjetivoValido(objetivo) {
  return ehObjeto(objetivo) && typeof objetivo.id === 'string' && objetivo.id !== ''
    && typeof objetivo.nome === 'string' && objetivo.nome.trim() !== ''
    && ehCentavos(objetivo.valorCentavos) && objetivo.valorCentavos > 0 && ehCentavos(objetivo.guardadoCentavos)
    && ehMes(objetivo.prazo) && (objetivo.agenda === undefined || ehAgendaValida(objetivo.agenda));
}

function ehMes(valor) {
  return ehObjeto(valor) && Number.isInteger(valor.ano) && Number.isInteger(valor.mes) && valor.mes >= 0 && valor.mes <= 11;
}

function ehDividaValida(divida) {
  return ehObjeto(divida) && typeof divida.id === 'string' && divida.id !== ''
    && typeof divida.nome === 'string' && divida.nome.trim() !== ''
    && Object.values(TIPO_DE_DIVIDA).includes(divida.tipo)
    && ehCentavos(divida.saldoCentavos) && ehCentavos(divida.parcelaCentavos)
    && Number.isFinite(divida.jurosAoMes) && divida.jurosAoMes >= 0 && divida.jurosAoMes <= 100
    && (divida.agenda === undefined || ehAgendaValida(divida.agenda));
}

function ehCentavos(valor) {
  return Number.isInteger(valor) && valor >= 0;
}

function centavosOuZero(valor) {
  return ehCentavos(valor) ? valor : 0;
}

function ehObjeto(valor) {
  return valor !== null && typeof valor === 'object' && !Array.isArray(valor);
}


// ── Parcelas: o que já está comprometido nos próximos meses ─────────────────
/**
 * Soma das parcelas de compras parceladas e de dívidas nos próximos meses e quanto a do próximo mês pesa na renda mensal.
 * @param {Array<Array>} listasDosProximosMeses lançamentos de cada mês seguinte, do mais próximo ao mais distante
 * @param {number} rendaMensalCentavos o que a pessoa costuma receber por mês (0 quando não se sabe)
 */
export function compromissoDasParcelas(listasDosProximosMeses, rendaMensalCentavos) {
  const parcelasDoMes = (lancamentos) => lancamentos
    .filter((lancamento) => lancamento.tipo === TIPO.DESPESA
      && (lancamento.parcela !== undefined || lancamento.plano?.tipo === TIPO_DE_PLANO.DIVIDA))
    .reduce((soma, { valorCentavos }) => soma + valorCentavos, 0);
  const porMes = listasDosProximosMeses.map(parcelasDoMes);
  const proximoMesCentavos = porMes[0] ?? 0;
  return {
    totalCentavos: porMes.reduce((soma, valor) => soma + valor, 0),
    proximoMesCentavos,
    percentualDaRenda: rendaMensalCentavos === 0 ? 0 : Math.round((proximoMesCentavos / rendaMensalCentavos) * 100),
  };
}
