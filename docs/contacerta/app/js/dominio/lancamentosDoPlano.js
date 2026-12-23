// Lançamentos do planejamento: o que cada plano (dívida, objetivo, reserva) põe nos meses, até acabar.
// Funções puras. O saldo da dívida e o guardado do objetivo e da reserva são sempre os de agora: marcar um
// lançamento como pago mexe neles, e o que falta é distribuído de novo nos meses que ainda não foram pagos.
import { CATEGORIA, ehCategoriaConhecida } from './categorias.js';
import {
  TIPO, TIPO_DE_PLANO, chaveDoMes, criarLancamento, deslocarMes, ehMesPosterior, limitarDiaAoMes,
} from './orcamento.js';
import { MAIOR_PRAZO_EM_MESES, alterarReserva, jurosDoMes, salvarDivida, salvarObjetivo } from './planejamento.js';

/** A reserva é uma só; dívidas e objetivos têm o id deles. */
const ID_DA_RESERVA = 'reserva';

const CATEGORIA_DO_PLANO = Object.freeze({
  [TIPO_DE_PLANO.DIVIDA]: CATEGORIA.DIVIDAS,
  [TIPO_DE_PLANO.OBJETIVO]: CATEGORIA.OBJETIVOS,
  [TIPO_DE_PLANO.RESERVA]: CATEGORIA.RESERVA,
});

export function chaveDoPlano({ tipo, id }) {
  return `${tipo}:${id}`;
}

/**
 * Os planos que entram nos meses (os que têm agenda), num formato só.
 * @param {{ metaDaReservaCentavos: number, nomeDaReserva: string }} reserva a meta é 0 enquanto o básico não é conhecido
 */
export function planosComAgenda(planejamento, { metaDaReservaCentavos, nomeDaReserva }) {
  const { dividas, objetivos, reserva } = planejamento;
  const planos = [
    ...dividas.map((divida) => ({ tipo: TIPO_DE_PLANO.DIVIDA, id: divida.id, nome: divida.nome, agenda: divida.agenda, dados: divida })),
    ...objetivos.map((objetivo) => ({ tipo: TIPO_DE_PLANO.OBJETIVO, id: objetivo.id, nome: objetivo.nome, agenda: objetivo.agenda, dados: objetivo })),
    {
      tipo: TIPO_DE_PLANO.RESERVA, id: ID_DA_RESERVA, nome: nomeDaReserva, agenda: reserva.agenda,
      dados: { ...reserva, metaCentavos: metaDaReservaCentavos },
    },
  ];
  return planos.filter(({ agenda }) => agenda !== undefined);
}

// ── Vezes: cada lançamento que o plano faz ──────────────────────────────────
// Uma por mês ou, no plano dividido entre as quinzenas, duas (`parte` 1 e 2, metade do valor em cada).
const MES_INTEIRO = [undefined];
const DUAS_QUINZENAS = [1, 2];

function partesDaAgenda({ segundoDia }) {
  return segundoDia === undefined ? MES_INTEIRO : DUAS_QUINZENAS;
}

function chaveDaVez({ ano, mes, parte }) {
  return parte === undefined ? chaveDoMes({ ano, mes }) : `${chaveDoMes({ ano, mes })}/${parte}`;
}

function diaDaVez({ dia, segundoDia }, parte) {
  return parte === 2 ? segundoDia : dia;
}

/** A 1ª metade leva o centavo que sobra. */
function valorDaVez(valorDoMes, parte) {
  if (parte === undefined) return valorDoMes;
  return parte === 1 ? Math.ceil(valorDoMes / 2) : Math.floor(valorDoMes / 2);
}

/** Os juros são do mês: no plano dividido, entram só na 1ª metade. */
function jurosDaVez(saldoCentavos, jurosAoMes, parte) {
  return parte === 2 ? 0 : jurosDoMes(saldoCentavos, jurosAoMes);
}

/** Paga ou pulada, a vez não volta. O mês inteiro ocupa as duas metades, e qualquer metade ocupa o mês inteiro. */
function criarFiltroDeVezesLivres(agenda, pagos) {
  const ocupadas = new Set([...pagos.map(({ ano, mes, lancamento }) => chaveDaVez({ ano, mes, parte: lancamento.plano.parte })), ...agenda.pulados]);
  return ({ ano, mes, parte }) => {
    const queConflitam = parte === undefined ? [undefined, ...DUAS_QUINZENAS] : [undefined, parte];
    return !queConflitam.some((outra) => ocupadas.has(chaveDaVez({ ano, mes, parte: outra })));
  };
}

/** Ainda há o que lançar neste mês? `pagos` são os lançamentos pagos do plano. */
export function temVezLivreNoMes(agenda, pagos, { ano, mes }) {
  const estaDisponivel = criarFiltroDeVezesLivres(agenda, pagos);
  return partesDaAgenda(agenda).some((parte) => estaDisponivel({ ano, mes, parte }));
}

// ── Cronograma ──────────────────────────────────────────────────────────────
/**
 * Quanto o plano põe em cada mês (ou em cada quinzena), do mês de hoje até acabar. Vezes já pagas ou puladas ficam de fora;
 * o valor que a pessoa mudou à mão é mantido e descontado do resto.
 * @param {object} plano um dos `planosComAgenda`
 * @param {{ hoje: { ano: number, mes: number }, lancados: Array<{ ano: number, mes: number, lancamento: object }> }} situacao
 *   `lancados`: os lançamentos deste plano que já estão nos meses, em ordem de data
 * @returns {Array<{ ano: number, mes: number, parte?: 1 | 2, valorCentavos: number }>}
 */
export function cronogramaDoPlano(plano, { hoje, lancados }) {
  const pagos = lancados.filter(({ lancamento }) => lancamento.pago);
  const emAberto = lancados.filter(({ lancamento }) => !lancamento.pago);
  const contexto = {
    hoje,
    estaDisponivel: criarFiltroDeVezesLivres(plano.agenda, pagos),
    atrasados: emAberto.filter((item) => ehMesPosterior(hoje, item))
      .map(({ lancamento }) => ({ valorCentavos: lancamento.valorCentavos, parte: lancamento.plano.parte })),
    ajustados: new Map(emAberto
      .filter((item) => item.lancamento.plano.ajustado && !ehMesPosterior(hoje, item))
      .map((item) => [chaveDaVez({ ...item, parte: item.lancamento.plano.parte }), item.lancamento.valorCentavos])),
  };
  return CRONOGRAMA_POR_TIPO[plano.tipo](plano, contexto).filter(({ valorCentavos, ajustado }) => valorCentavos > 0 || ajustado)
    .map(({ ano, mes, parte, valorCentavos }) => ({ ano, mes, ...(parte ? { parte } : {}), valorCentavos }));
}

const CRONOGRAMA_POR_TIPO = {
  [TIPO_DE_PLANO.DIVIDA]: cronogramaDaDivida,
  [TIPO_DE_PLANO.OBJETIVO]: cronogramaDoObjetivo,
  [TIPO_DE_PLANO.RESERVA]: cronogramaDaReserva,
};

function cronogramaDaDivida({ agenda, dados }, contexto) {
  if (dados.parcelaCentavos === 0) return pagamentoUnico(dados.saldoCentavos, agenda, contexto);
  return parcelasAteZerar({
    faltaCentavos: dados.saldoCentavos, parcelaCentavos: dados.parcelaCentavos, jurosAoMes: dados.jurosAoMes, agenda,
  }, contexto);
}

/** O que ficou para trás na reserva não é dívida: simplesmente não foi guardado, e continua faltando. */
function cronogramaDaReserva({ agenda, dados }, contexto) {
  return parcelasAteZerar({
    faltaCentavos: dados.metaCentavos - dados.saldoCentavos, parcelaCentavos: agenda.porMesCentavos, jurosAoMes: 0, agenda,
  }, { ...contexto, atrasados: [] });
}

function pagamentoUnico(saldoCentavos, agenda, { hoje, estaDisponivel, atrasados, ajustados }) {
  const jaEstaAtrasado = atrasados.length > 0;
  if (saldoCentavos <= 0 || jaEstaAtrasado || ehMesPosterior(hoje, agenda.inicio)) return [];
  const vezes = partesDaAgenda(agenda).map((parte) => ({ ...agenda.inicio, parte })).filter(estaDisponivel);
  return distribuir(saldoCentavos, vezes, ajustados);
}

/** Parcelas iguais, com os juros do mês sobre o que falta; a última é só o que resta. Atrasadas contam como a pagar antes. */
function parcelasAteZerar({ faltaCentavos, parcelaCentavos, jurosAoMes, agenda }, { hoje, estaDisponivel, atrasados, ajustados }) {
  const nuncaTermina = parcelaCentavos <= jurosDoMes(faltaCentavos, jurosAoMes);
  if (nuncaTermina) return [];
  const depoisDePagar = (saldo, { valorCentavos, parte }) => Math.max(0, saldo + jurosDaVez(saldo, jurosAoMes, parte) - valorCentavos);
  const maximoDeVezes = MAIOR_PRAZO_EM_MESES * partesDaAgenda(agenda).length;
  let saldo = atrasados.reduce(depoisDePagar, faltaCentavos);
  const cronograma = [];
  for (const vez of vezesDisponiveis(agenda, hoje, estaDisponivel)) {
    if (saldo <= 0 || cronograma.length >= maximoDeVezes) break;
    const ajustadoCentavos = ajustados.get(chaveDaVez(vez));
    const paraQuitar = saldo + jurosDaVez(saldo, jurosAoMes, vez.parte);
    const valorCentavos = ajustadoCentavos ?? Math.min(valorDaVez(parcelaCentavos, vez.parte), paraQuitar);
    cronograma.push({ ...vez, valorCentavos, ajustado: ajustadoCentavos !== undefined });
    saldo = depoisDePagar(saldo, { valorCentavos, parte: vez.parte });
  }
  return cronograma;
}

/** O que falta, dividido pelas vezes até o prazo. Sem vez livre até lá, tudo vai para a próxima. */
function cronogramaDoObjetivo({ agenda, dados }, { hoje, estaDisponivel, ajustados }) {
  const faltaCentavos = dados.valorCentavos - dados.guardadoCentavos;
  let semAjustados = faltaCentavos;
  let livres = 0;
  const vezes = [];
  for (const vez of vezesDisponiveis(agenda, hoje, estaDisponivel)) {
    const passouDoPrazo = ehMesPosterior(vez, dados.prazo) && livres > 0;
    if (semAjustados <= 0 || passouDoPrazo) break;
    vezes.push(vez);
    const ajustadoCentavos = ajustados.get(chaveDaVez(vez));
    if (ajustadoCentavos === undefined) livres += 1;
    else semAjustados -= ajustadoCentavos;
  }
  return distribuir(faltaCentavos, vezes, ajustados);
}

/** Reparte o valor por igual entre as vezes; as que a pessoa ajustou à mão ficam como estão e são descontadas antes. */
function distribuir(faltaCentavos, vezes, ajustados) {
  const comAjuste = vezes.map((vez) => ({ ...vez, ajustadoCentavos: ajustados.get(chaveDaVez(vez)) }));
  let livres = comAjuste.filter(({ ajustadoCentavos }) => ajustadoCentavos === undefined).length;
  let resta = comAjuste.reduce((falta, { ajustadoCentavos = 0 }) => falta - ajustadoCentavos, faltaCentavos);
  return comAjuste.map(({ ajustadoCentavos, ...vez }) => {
    if (ajustadoCentavos !== undefined) return { ...vez, valorCentavos: ajustadoCentavos, ajustado: true };
    const valorCentavos = Math.max(0, Math.ceil(resta / livres));
    resta -= valorCentavos;
    livres -= 1;
    return { ...vez, valorCentavos };
  });
}

/** As vezes livres a partir do início do plano, sem voltar para antes do mês de hoje. Não tem fim: quem usa decide quando parar. */
function* vezesDisponiveis(agenda, hoje, estaDisponivel) {
  let { ano, mes } = ehMesPosterior(agenda.inicio, hoje) ? agenda.inicio : hoje;
  while (true) {
    for (const parte of partesDaAgenda(agenda)) if (estaDisponivel({ ano, mes, parte })) yield { ano, mes, parte };
    ({ ano, mes } = deslocarMes({ ano, mes }, 1));
  }
}

// ── Lançamentos de um mês ───────────────────────────────────────────────────
/**
 * O mês de acordo com os planos: inclui o que falta, atualiza o que mudou e tira o que não vale mais.
 * Lançamento pago, ou que não veio de um plano, fica como está; o que a pessoa mudou à mão também, enquanto o plano o usar.
 * @param {object[]} lancamentos
 * @param {Array<{ plano: object, parte?: 1 | 2, valorCentavos: number, fonte?: string }>} previstos o que os cronogramas pedem para este mês
 * @param {{ mes: { ano: number, mes: number }, gerarId: () => string, ehLinhaVaziaDaReserva: (lancamento: object) => boolean }} contexto
 * @returns {object[]} a própria lista recebida, quando nada muda
 */
export function aplicarPlanosAoMes(lancamentos, previstos, { mes, gerarId, ehLinhaVaziaDaReserva }) {
  const chaveNoMes = (plano, parte) => `${chaveDoPlano(plano)}/${parte ?? ''}`;
  const faltamLancar = new Map(previstos.map((previsto) => [chaveNoMes(previsto.plano, previsto.parte), previsto]));
  let mudou = false;
  const mantidos = lancamentos.flatMap((lancamento) => {
    if (!lancamento.plano || lancamento.pago) return [lancamento];
    const chave = chaveNoMes(lancamento.plano, lancamento.plano.parte);
    const previsto = faltamLancar.get(chave);
    faltamLancar.delete(chave);
    const atualizado = previsto && atualizar(lancamento, previsto, mes);
    if (atualizado !== lancamento) mudou = true;
    return atualizado ? [atualizado] : [];
  });
  if (!mudou && faltamLancar.size === 0) return lancamentos;
  const novos = [...faltamLancar.values()].map((previsto) => novoLancamento(previsto, mes, gerarId));
  const substituiLinhaVazia = novos.some(({ plano }) => plano.tipo === TIPO_DE_PLANO.RESERVA);
  return [...(substituiLinhaVazia ? mantidos.filter((lancamento) => !ehLinhaVaziaDaReserva(lancamento)) : mantidos), ...novos];
}

function atualizar(lancamento, { plano, parte, valorCentavos }, { ano, mes }) {
  if (lancamento.plano.ajustado) return lancamento;
  const dia = limitarDiaAoMes(diaDaVez(plano.agenda, parte), ano, mes);
  const estaEmDia = lancamento.valorCentavos === valorCentavos && lancamento.dia === dia && lancamento.descricao === plano.nome;
  return estaEmDia ? lancamento : criarLancamento({ ...lancamento, descricao: plano.nome, valorCentavos, dia });
}

function novoLancamento({ plano, parte, valorCentavos, fonte }, { ano, mes }, gerarId) {
  const categoria = CATEGORIA_DO_PLANO[plano.tipo];
  return criarLancamento({
    id: gerarId(),
    descricao: plano.nome,
    tipo: TIPO.DESPESA,
    valorCentavos,
    dia: limitarDiaAoMes(diaDaVez(plano.agenda, parte), ano, mes),
    categoria: ehCategoriaConhecida(categoria) ? categoria : undefined,
    fonte,
    plano: { tipo: plano.tipo, id: plano.id, parte },
  });
}

/** As alterações feitas à mão num lançamento de plano o marcam, para o recálculo não passar por cima. */
export function comMarcaDeAjuste(lancamento, alteracoes) {
  const mudaAlgo = Object.entries(alteracoes).some(([campo, valor]) => lancamento[campo] !== valor);
  return lancamento.plano && mudaAlgo ? { ...alteracoes, plano: { ...lancamento.plano, ajustado: true } } : alteracoes;
}

// ── Pagamento ───────────────────────────────────────────────────────────────
/**
 * Marca o lançamento como pago e leva o pagamento ao plano: baixa o saldo da dívida (descontados os juros do mês)
 * ou soma no que já foi guardado. O lançamento guarda quanto abateu, para desmarcar desfazer exatamente isso.
 * @returns {{ planejamento: object, lancamento: object }}
 */
export function registrarPagamento(planejamento, lancamento) {
  if (lancamento.pago) return { planejamento, lancamento };
  const abatidoCentavos = quantoAbate(planejamento, lancamento);
  if (abatidoCentavos === undefined) return { planejamento, lancamento: criarLancamento({ ...lancamento, pago: true }) };
  return {
    planejamento: abaterDoPlano(planejamento, lancamento.plano, abatidoCentavos),
    lancamento: criarLancamento({ ...lancamento, pago: true, plano: { ...lancamento.plano, abatidoCentavos } }),
  };
}

export function desfazerPagamento(planejamento, lancamento) {
  if (!lancamento.pago) return { planejamento, lancamento };
  const reaberto = criarLancamento({
    ...lancamento, pago: false, ...(lancamento.plano ? { plano: { ...lancamento.plano, abatidoCentavos: undefined } } : {}),
  });
  const abatido = lancamento.plano?.abatidoCentavos;
  if (abatido === undefined) return { planejamento, lancamento: reaberto };
  return { planejamento: abaterDoPlano(planejamento, lancamento.plano, -abatido), lancamento: reaberto };
}

/** undefined quando o lançamento não é de um plano, ou o plano já foi excluído. */
function quantoAbate(planejamento, { plano, valorCentavos }) {
  if (!plano) return undefined;
  if (plano.tipo === TIPO_DE_PLANO.RESERVA) return valorCentavos;
  if (plano.tipo === TIPO_DE_PLANO.OBJETIVO) return acharPorId(planejamento.objetivos, plano.id) && valorCentavos;
  const divida = acharPorId(planejamento.dividas, plano.id);
  if (!divida) return undefined;
  const juros = divida.parcelaCentavos === 0 ? 0 : jurosDaVez(divida.saldoCentavos, divida.jurosAoMes, plano.parte);
  return Math.min(valorCentavos - juros, divida.saldoCentavos);
}

function abaterDoPlano(planejamento, { tipo, id }, centavos) {
  if (tipo === TIPO_DE_PLANO.RESERVA) {
    return alterarReserva(planejamento, { saldoCentavos: Math.max(0, planejamento.reserva.saldoCentavos + centavos) });
  }
  if (tipo === TIPO_DE_PLANO.OBJETIVO) {
    const objetivo = acharPorId(planejamento.objetivos, id);
    return objetivo ? salvarObjetivo(planejamento, { ...objetivo, guardadoCentavos: Math.max(0, objetivo.guardadoCentavos + centavos) }) : planejamento;
  }
  const divida = acharPorId(planejamento.dividas, id);
  return divida ? salvarDivida(planejamento, { ...divida, saldoCentavos: Math.max(0, divida.saldoCentavos - centavos) }) : planejamento;
}

/** Tira o mês (ou só a metade dele que o lançamento era) do cronograma: o plano continua nos outros. */
export function pularMesDoPlano(planejamento, { tipo, id, parte }, { ano, mes }) {
  const comMesPulado = (item) => ({ ...item, agenda: { ...item.agenda, pulados: [...new Set([...item.agenda.pulados, chaveDaVez({ ano, mes, parte })])] } });
  if (tipo === TIPO_DE_PLANO.RESERVA) {
    return planejamento.reserva.agenda ? alterarReserva(planejamento, comMesPulado(planejamento.reserva)) : planejamento;
  }
  const [lista, salvar] = tipo === TIPO_DE_PLANO.OBJETIVO ? [planejamento.objetivos, salvarObjetivo] : [planejamento.dividas, salvarDivida];
  const item = acharPorId(lista, id);
  return item?.agenda ? salvar(planejamento, comMesPulado(item)) : planejamento;
}

function acharPorId(lista, id) {
  return lista.find((item) => item.id === id);
}
