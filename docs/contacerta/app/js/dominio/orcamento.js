// Regras do orçamento, por mês ou por quinzena. Funções puras: recebem dados, devolvem dados novos.
import { CATEGORIAS_DE_DINHEIRO_GUARDADO, ehIdDeCategoria } from './categorias.js';
import { FONTE_PADRAO, ehIdDeFonte, fonteDoLancamento } from './fontes.js';

export const TIPO = Object.freeze({ RECEITA: 'receita', DESPESA: 'despesa' });
export const QUINZENA = Object.freeze({ PRIMEIRA: 'primeira', SEGUNDA: 'segunda' });
/** Forma de controlar o orçamento: o mês inteiro de uma vez ou dividido em duas quinzenas. */
export const MODO = Object.freeze({ MENSAL: 'mensal', QUINZENAL: 'quinzenal' });
/** Parte do mês mostrada na tela: o mês inteiro (modo mensal) ou uma das quinzenas (modo quinzenal). */
export const PERIODO = Object.freeze({ MES_INTEIRO: 'mes', ...QUINZENA });
/** De onde vem um lançamento do planejamento. */
export const TIPO_DE_PLANO = Object.freeze({ DIVIDA: 'divida', OBJETIVO: 'objetivo', RESERVA: 'reserva' });
export const MESES_NO_ANO = 12;

const ULTIMO_DIA_DA_PRIMEIRA_QUINZENA = 15;
const MAIOR_DIA_POSSIVEL = 31;

export class ErroLancamentoInvalido extends Error {
  constructor(motivo) {
    super(`Lançamento inválido: ${motivo}`);
    this.name = 'ErroLancamentoInvalido';
  }
}

export class ErroCopiaParaMesAnterior extends Error {
  constructor(origem, destino) {
    super(`Só é possível copiar para meses seguintes: ${rotuloDoMes(origem)} → ${rotuloDoMes(destino)}`);
    this.name = 'ErroCopiaParaMesAnterior';
  }
}

function rotuloDoMes({ ano, mes }) {
  return `${String(mes + 1).padStart(2, '0')}/${ano}`;
}

export function diasNoMes(ano, mes) {
  return new Date(ano, mes + 1, 0).getDate();
}

export function limitarDiaAoMes(dia, ano, mes) {
  return Math.min(Math.max(dia, 1), diasNoMes(ano, mes));
}

export function quinzenaDoDia(dia) {
  return dia <= ULTIMO_DIA_DA_PRIMEIRA_QUINZENA ? QUINZENA.PRIMEIRA : QUINZENA.SEGUNDA;
}

export function intervaloDaQuinzena(quinzena, ano, mes) {
  return quinzena === QUINZENA.PRIMEIRA
    ? { primeiroDia: 1, ultimoDia: ULTIMO_DIA_DA_PRIMEIRA_QUINZENA }
    : { primeiroDia: ULTIMO_DIA_DA_PRIMEIRA_QUINZENA + 1, ultimoDia: diasNoMes(ano, mes) };
}

/**
 * Partes do mês exibidas na tela: uma só no modo mensal, as duas quinzenas no quinzenal.
 * @returns {Array<{ periodo: string, primeiroDia: number, ultimoDia: number }>}
 */
export function periodosDoMes(modo, ano, mes) {
  if (modo === MODO.MENSAL) return [{ periodo: PERIODO.MES_INTEIRO, primeiroDia: 1, ultimoDia: diasNoMes(ano, mes) }];
  return [QUINZENA.PRIMEIRA, QUINZENA.SEGUNDA].map((quinzena) => ({ periodo: quinzena, ...intervaloDaQuinzena(quinzena, ano, mes) }));
}

/** Período em que o dia cai, para abrir a tela já na parte do mês em que estamos. */
export function periodoDoDia(modo, dia) {
  return modo === MODO.MENSAL ? PERIODO.MES_INTEIRO : quinzenaDoDia(dia);
}

/**
 * Dia sugerido para um lançamento novo: hoje, se hoje está no período mostrado; senão, o primeiro dia do período.
 * @param {{ mesAberto: {ano:number, mes:number}, intervalo: {primeiroDia:number, ultimoDia:number},
 *           hoje: {ano:number, mes:number, dia:number} }} dados
 */
export function diaSugerido({ mesAberto, intervalo, hoje }) {
  const ehOMesDeHoje = mesAberto.ano === hoje.ano && mesAberto.mes === hoje.mes;
  const estaNoIntervalo = hoje.dia >= intervalo.primeiroDia && hoje.dia <= intervalo.ultimoDia;
  return ehOMesDeHoje && estaNoIntervalo ? hoje.dia : intervalo.primeiroDia;
}

/** O mês `deslocamento` meses depois (ou antes, se negativo) de `referencia`, atravessando o ano se preciso. */
export function deslocarMes(referencia, deslocamento) {
  const primeiroDia = new Date(referencia.ano, referencia.mes + deslocamento, 1);
  return { ano: primeiroDia.getFullYear(), mes: primeiroDia.getMonth() };
}

/** 2027-03 (mês de 0 a 11 → 01 a 12): identifica o mês e ordena como as datas. */
export function chaveDoMes({ ano, mes }) {
  return `${ano}-${String(mes + 1).padStart(2, '0')}`;
}

/** Os `quantidade` meses depois de `referencia`. */
export function mesesSeguintes(referencia, quantidade) {
  return Array.from({ length: quantidade }, (_, indice) => deslocarMes(referencia, indice + 1));
}

export function ehMesPosterior(mes, referencia) {
  return mes.ano > referencia.ano || (mes.ano === referencia.ano && mes.mes > referencia.mes);
}

/**
 * Cópias (com ids novos) dos lançamentos de `origem` para `destino`, que precisa ser um mês seguinte.
 * Dias que não existem no destino (ex.: 30 em fevereiro) vão para o último dia do mês.
 * As cópias chegam como não pagas (o pagamento de um mês não quita o do outro) e sem a chave do cupom.
 * Parcelas e lançamentos do planejamento não são copiados: cada mês já tem o seu (ver `mesclarCopiaNoDestino`).
 */
export function copiarLancamentosParaMes(lancamentos, { origem, destino, gerarId }) {
  if (!ehMesPosterior(destino, origem)) throw new ErroCopiaParaMesAnterior(origem, destino);
  return lancamentos.filter((lancamento) => !temLugarProprioNoMes(lancamento)).map((lancamento) => criarLancamento({
    ...lancamento,
    chaveDoCupom: undefined,
    id: gerarId(),
    pago: false,
    dia: limitarDiaAoMes(lancamento.dia, destino.ano, destino.mes),
  }));
}

/** Parcela ou lançamento do planejamento: quem o pôs no mês já cuidou dos outros meses. */
function temLugarProprioNoMes({ parcela, plano }) {
  return parcela !== undefined || plano !== undefined;
}

/** O mês de destino depois da cópia: as parcelas e os planos que ele já tinha continuam; o resto é trocado pela cópia. */
export function mesclarCopiaNoDestino(lancamentosDoDestino, copias) {
  return [...lancamentosDoDestino.filter(temLugarProprioNoMes), ...copias];
}

/**
 * Compra parcelada: uma parcela em cada mês, a partir de `mesInicial`, com "(1/10)", "(2/10)"... na descrição.
 * `valorDaParcelaCentavos` é o valor de cada parcela. Devolve o mês de cada parcela e o lançamento dela.
 * @returns {Array<{ ano: number, mes: number, lancamento: object }>}
 */
export function parcelarCompra({ descricao, valorDaParcelaCentavos, parcelas, dia, categoria, fonte, mesInicial, gerarId }) {
  if (!Number.isInteger(parcelas) || parcelas < 2) throw new ErroLancamentoInvalido(`parcelas ${parcelas}`);
  const grupo = gerarId();
  return Array.from({ length: parcelas }, (_, indice) => {
    const mesDaParcela = deslocarMes(mesInicial, indice);
    return {
      ...mesDaParcela,
      lancamento: criarLancamento({
        id: gerarId(),
        descricao: `${String(descricao).trim()} (${indice + 1}/${parcelas})`,
        tipo: TIPO.DESPESA,
        valorCentavos: valorDaParcelaCentavos,
        dia: limitarDiaAoMes(dia, mesDaParcela.ano, mesDaParcela.mes),
        categoria,
        fonte,
        parcela: { grupo, numero: indice + 1, total: parcelas },
      }),
    };
  });
}

/**
 * Conta fixa que se repete: uma cópia em cada um dos `meses` seguintes, ligadas pelo id da recorrência.
 * Um mês que já tem essa recorrência não recebe outra; os outros lançamentos do mês ficam como estão.
 * @param {(mes: { ano: number, mes: number }) => object[]} lancamentosDoMes
 * @returns {Array<{ ano: number, mes: number, lancamentos: object[] }>} só os meses que mudam
 */
export function repetirNosMesesSeguintes(lancamento, { mesDeOrigem, meses, lancamentosDoMes, gerarId }) {
  return mesesSeguintes(mesDeOrigem, meses).flatMap((destino) => {
    const atuais = lancamentosDoMes(destino);
    if (atuais.some((item) => item.recorrencia === lancamento.recorrencia)) return [];
    const copia = criarLancamento({
      ...lancamento, chaveDoCupom: undefined, id: gerarId(), pago: false, dia: limitarDiaAoMes(lancamento.dia, destino.ano, destino.mes),
    });
    return [{ ...destino, lancamentos: [...atuais, copia] }];
  });
}

/**
 * `pago` marca o gasto já quitado; dados salvos antes dessa marca chegam sem ela e valem como não pagos.
 * `categoria` é só dos gastos e é opcional: sem ela, o gasto aparece como "sem categoria" nos gráficos.
 * `fonte` é a fonte de recebimento de onde o dinheiro veio (recebimento) ou com a qual se paga (gasto); a padrão não é guardada.
 * `parcela` ({ grupo, numero, total }) marca uma parcela de compra parcelada, espalhada pelos meses.
 * `recorrencia` (um id) liga as cópias de uma conta fixa que se repete todo mês.
 * `chaveDoCupom` (a chave de acesso de 44 posições) marca o gasto lançado pela leitura de um cupom fiscal.
 * `plano` ({ tipo, id }) liga o gasto à dívida, ao objetivo ou à reserva que o pôs no mês; `parte` (1 ou 2) diz qual
 * metade ele é, quando o plano se divide entre as quinzenas; `ajustado` diz que a pessoa
 * o mudou à mão e `abatidoCentavos`, quanto o pagamento mexeu no plano.
 * Todos são opcionais: dados salvos antes deles chegam sem eles e continuam valendo.
 */
export function criarLancamento({
  id, descricao, tipo, valorCentavos, dia, pago = false, categoria, fonte, parcela, recorrencia, chaveDoCupom, plano,
}) {
  const descricaoLimpa = String(descricao ?? '').trim();
  if (!id) throw new ErroLancamentoInvalido('id ausente');
  if (descricaoLimpa === '') throw new ErroLancamentoInvalido('descrição vazia');
  if (!Object.values(TIPO).includes(tipo)) throw new ErroLancamentoInvalido(`tipo "${tipo}"`);
  if (!Number.isInteger(valorCentavos) || valorCentavos < 0) {
    throw new ErroLancamentoInvalido(`valor ${valorCentavos}`);
  }
  if (!Number.isInteger(dia) || dia < 1 || dia > MAIOR_DIA_POSSIVEL) {
    throw new ErroLancamentoInvalido(`dia ${dia}`);
  }
  if (typeof pago !== 'boolean') throw new ErroLancamentoInvalido(`marca de pago ${pago}`);
  // Só o formato: a categoria pode ter saído do cadastro depois (o gasto passa a contar como sem categoria).
  if (categoria !== undefined && !ehIdDeCategoria(categoria)) throw new ErroLancamentoInvalido(`categoria "${categoria}"`);
  if (fonte !== undefined && !ehIdDeFonte(fonte)) throw new ErroLancamentoInvalido(`fonte "${fonte}"`);
  if (parcela !== undefined && !ehParcelaValida(parcela)) throw new ErroLancamentoInvalido(`parcela ${JSON.stringify(parcela)}`);
  if (recorrencia !== undefined && (typeof recorrencia !== 'string' || recorrencia === '')) {
    throw new ErroLancamentoInvalido(`recorrência ${recorrencia}`);
  }
  if (chaveDoCupom !== undefined && !ehChaveDoCupom(chaveDoCupom)) throw new ErroLancamentoInvalido(`chave do cupom ${chaveDoCupom}`);
  if (plano !== undefined && !ehPlanoValido(plano)) throw new ErroLancamentoInvalido(`plano ${JSON.stringify(plano)}`);
  const categoriaDoGasto = tipo === TIPO.DESPESA && categoria !== undefined ? { categoria } : {};
  const daFonte = fonte !== undefined && fonte !== FONTE_PADRAO ? { fonte } : {};
  const daParcela = tipo === TIPO.DESPESA && parcela !== undefined
    ? { parcela: Object.freeze({ grupo: parcela.grupo, numero: parcela.numero, total: parcela.total }) } : {};
  const daRecorrencia = recorrencia !== undefined ? { recorrencia } : {};
  const doCupom = tipo === TIPO.DESPESA && chaveDoCupom !== undefined ? { chaveDoCupom } : {};
  const doPlano = tipo === TIPO.DESPESA && plano !== undefined ? { plano: copiarPlano(plano) } : {};
  return Object.freeze({
    id, descricao: descricaoLimpa, tipo, valorCentavos, dia, pago, ...categoriaDoGasto, ...daFonte, ...daParcela, ...daRecorrencia, ...doCupom, ...doPlano,
  });
}

/** Só o formato (44 letras e números); a chave já foi conferida na leitura do cupom. */
function ehChaveDoCupom(chave) {
  return typeof chave === 'string' && /^[0-9A-Z]{44}$/.test(chave);
}

function ehParcelaValida(parcela) {
  return parcela !== null && typeof parcela === 'object'
    && typeof parcela.grupo === 'string' && parcela.grupo !== ''
    && Number.isInteger(parcela.total) && parcela.total >= 2
    && Number.isInteger(parcela.numero) && parcela.numero >= 1 && parcela.numero <= parcela.total;
}

function ehPlanoValido(plano) {
  return plano !== null && typeof plano === 'object'
    && Object.values(TIPO_DE_PLANO).includes(plano.tipo)
    && typeof plano.id === 'string' && plano.id !== ''
    && [undefined, 1, 2].includes(plano.parte)
    && (plano.abatidoCentavos === undefined || Number.isInteger(plano.abatidoCentavos));
}

function copiarPlano({ tipo, id, parte, ajustado, abatidoCentavos }) {
  return Object.freeze({
    tipo, id,
    ...(parte ? { parte } : {}),
    ...(ajustado ? { ajustado: true } : {}),
    ...(abatidoCentavos !== undefined ? { abatidoCentavos } : {}),
  });
}

/** Dá a `categoria` aos gastos com essa descrição que ainda não têm categoria; os outros lançamentos voltam intactos. */
export function categorizarGastosSemCategoria(lancamentos, descricao, categoria) {
  const precisaDeCategoria = (lancamento) =>
    lancamento.tipo === TIPO.DESPESA && lancamento.categoria === undefined && lancamento.descricao === descricao;
  return lancamentos.map((lancamento) =>
    (precisaDeCategoria(lancamento) ? criarLancamento({ ...lancamento, categoria }) : lancamento));
}

/**
 * Dá a `fonte` aos lançamentos da mesma conta que `modelo` (as outras parcelas, as repetições, o mesmo plano ou a mesma
 * descrição) que ainda usam a fonte que ele usava; os outros lançamentos voltam intactos.
 */
export function trocarFonteDaMesmaConta(lancamentos, modelo, fonte) {
  const deveTrocar = (lancamento) => ehDaMesmaConta(lancamento, modelo) && fonteDoLancamento(lancamento) === fonteDoLancamento(modelo);
  return lancamentos.map((lancamento) => (deveTrocar(lancamento) ? criarLancamento({ ...lancamento, fonte }) : lancamento));
}

function ehDaMesmaConta(um, outro) {
  if (um.tipo !== outro.tipo) return false;
  return um.descricao === outro.descricao
    || (um.parcela !== undefined && um.parcela.grupo === outro.parcela?.grupo)
    || (um.recorrencia !== undefined && um.recorrencia === outro.recorrencia)
    || (um.plano !== undefined && um.plano.tipo === outro.plano?.tipo && um.plano.id === outro.plano.id);
}

/** Tira a categoria dos gastos em que `deveRetirar(categoria)` vale; os outros lançamentos voltam intactos. */
export function retirarCategorias(lancamentos, deveRetirar) {
  return lancamentos.map((lancamento) => (lancamento.categoria !== undefined && deveRetirar(lancamento.categoria)
    ? criarLancamento({ ...lancamento, categoria: undefined }) : lancamento));
}

export function adicionarLancamento(lancamentos, novoLancamento) {
  return [...lancamentos, novoLancamento];
}

export function removerLancamento(lancamentos, id) {
  return lancamentos.filter((lancamento) => lancamento.id !== id);
}

export function alterarLancamento(lancamentos, id, alteracoes) {
  if (!lancamentos.some((lancamento) => lancamento.id === id)) {
    throw new ErroLancamentoInvalido(`id "${id}" não encontrado`);
  }
  return lancamentos.map((lancamento) =>
    lancamento.id === id ? criarLancamento({ ...lancamento, ...alteracoes, id }) : lancamento,
  );
}

/** Lançamentos com dia dentro do intervalo: recebimentos primeiro, depois gastos; em cada grupo, por dia. */
export function lancamentosDoIntervalo(lancamentos, { primeiroDia, ultimoDia }) {
  return ordenarParaExibicao(lancamentos.filter(({ dia }) => dia >= primeiroDia && dia <= ultimoDia));
}

function ordenarParaExibicao(lancamentos) {
  return [...lancamentos].sort((a, b) => pesoDoTipo(a) - pesoDoTipo(b) || a.dia - b.dia);
}

function pesoDoTipo(lancamento) {
  return lancamento.tipo === TIPO.RECEITA ? 0 : 1;
}

/** Dinheiro guardado (reserva, objetivos, poupança, investimento) sai da conta, mas não é gasto: é do próprio bolso para o futuro. */
export function ehDinheiroGuardado(lancamento) {
  return lancamento.tipo === TIPO.DESPESA && CATEGORIAS_DE_DINHEIRO_GUARDADO.includes(lancamento.categoria);
}

/**
 * Totais de uma lista de lançamentos: o que entrou, o que foi gasto, o que foi guardado e o que sobrou.
 * `saldo` é o que sobrou depois de gastar e de guardar.
 */
export function totalizar(lancamentos) {
  const recebido = somarValores(lancamentos.filter((lancamento) => lancamento.tipo === TIPO.RECEITA));
  const guardado = somarValores(lancamentos.filter(ehDinheiroGuardado));
  const gasto = somarValores(lancamentos.filter((lancamento) => lancamento.tipo === TIPO.DESPESA && !ehDinheiroGuardado(lancamento)));
  return { recebido, gasto, guardado, saldo: recebido - gasto - guardado };
}

function somarValores(lancamentos) {
  return lancamentos.reduce((soma, lancamento) => soma + lancamento.valorCentavos, 0);
}

/**
 * O ano na visão escolhida: 12 meses ou 24 quinzenas, em ordem.
 * @param {Array<Array>} lancamentosPorMes - 12 listas, de janeiro (0) a dezembro (11).
 * @returns {Array<{ mes: number, periodo: string, lancamentos: object[] }>}
 */
export function dividirAnoEmPeriodos(lancamentosPorMes, modo, ano) {
  return lancamentosPorMes.flatMap((lancamentos, mes) => periodosDoMes(modo, ano, mes).map((intervalo) => ({
    mes, periodo: intervalo.periodo, lancamentos: lancamentosDoIntervalo(lancamentos, intervalo),
  })));
}

/** @param {Array<Array>} lancamentosPorPeriodo - uma lista por mês ou por quinzena do ano, em ordem. */
export function resumirAno(lancamentosPorPeriodo) {
  const totaisPorPeriodo = lancamentosPorPeriodo.map(totalizar);
  const recebido = somar(totaisPorPeriodo.map((total) => total.recebido));
  const gasto = somar(totaisPorPeriodo.map((total) => total.gasto));
  const guardado = somar(totaisPorPeriodo.map((total) => total.guardado));
  const saidas = lancamentosPorPeriodo.flat().filter((lancamento) => lancamento.tipo === TIPO.DESPESA);
  const gastosPorCategoria = agruparGastosPorCategoria(lancamentosPorPeriodo.flat().filter((lancamento) => !ehDinheiroGuardado(lancamento)));

  return {
    recebido,
    gasto,
    guardado,
    saldo: recebido - gasto - guardado,
    /** Gastos e valores guardados já marcados como pagos: o dinheiro que de fato saiu. */
    jaSaiu: somarValores(saidas.filter((lancamento) => lancamento.pago)),
    /** Gastos e valores guardados ainda não pagos: previstos (meses copiados para a frente, contas em aberto). */
    previsto: somarValores(saidas.filter((lancamento) => !lancamento.pago)),
    mediaDeGasto: mediaDosPeriodosComGasto(totaisPorPeriodo),
    percentualComprometido: recebido === 0 ? 0 : Math.round((gasto / recebido) * 100),
    percentualGuardado: recebido === 0 ? 0 : Math.round((guardado / recebido) * 100),
    gastosPorPeriodo: totaisPorPeriodo.map((total) => total.gasto),
    guardadoPorPeriodo: totaisPorPeriodo.map((total) => total.guardado),
    gastosPorCategoria,
    maiorCategoria: gastosPorCategoria[0] ?? { descricao: '—', totalCentavos: 0 },
  };
}

/** Média só dos períodos que têm gasto: os futuros, ainda zerados, não puxam a média para baixo. */
function mediaDosPeriodosComGasto(totaisPorPeriodo) {
  const gastosDosPeriodos = totaisPorPeriodo.map((total) => total.gasto).filter((gasto) => gasto > 0);
  return gastosDosPeriodos.length === 0 ? 0 : Math.round(somar(gastosDosPeriodos) / gastosDosPeriodos.length);
}

function somar(valores) {
  return valores.reduce((soma, valor) => soma + valor, 0);
}

/** Soma dos gastos por descrição, do maior para o menor; gastos sem valor ficam de fora. */
export function agruparGastosPorCategoria(lancamentos) {
  const totais = new Map();
  for (const { tipo, descricao, valorCentavos } of lancamentos) {
    if (tipo !== TIPO.DESPESA || valorCentavos === 0) continue;
    totais.set(descricao, (totais.get(descricao) ?? 0) + valorCentavos);
  }
  return [...totais]
    .map(([descricao, totalCentavos]) => ({ descricao, totalCentavos }))
    .sort((a, b) => b.totalCentavos - a.totalCentavos);
}
