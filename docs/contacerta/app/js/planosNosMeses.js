import { ErroAnoCorrompido } from './dados/repositorioOrcamento.js';
import {
  aplicarPlanosAoMes, chaveDoPlano, comMarcaDeAjuste, cronogramaDoPlano, desfazerPagamento, planosComAgenda, pularMesDoPlano,
  registrarPagamento, temVezLivreNoMes,
} from './dominio/lancamentosDoPlano.js';
import { MESES_NO_ANO, TIPO, TIPO_DE_PLANO, chaveDoMes, deslocarMes, ehMesPosterior } from './dominio/orcamento.js';

/** Até aqui os meses são criados se preciso; daí em diante, cada ano recebe os seus lançamentos quando a pessoa o abre. */
const MESES_LANCADOS_ADIANTE = 12;
/** Até onde procurar, em volta de hoje, anos salvos com lançamentos de planos. */
const ANOS_PROCURADOS = Object.freeze({ antesDeHoje: 50, depoisDeHoje: 100 });

/**
 * Mantém os meses de acordo com o planejamento: põe as parcelas das dívidas e o que guardar para os objetivos e a
 * reserva, do mês de hoje até cada plano acabar, e leva ao plano o que foi pago.
 * `sincronizar` pode ser chamado quantas vezes for: só grava o que mudou.
 * @param {{ repositorio: object, repositorioDoPlanejamento: object, hoje: () => { ano: number, mes: number },
 *           reserva: () => { metaDaReservaCentavos: number, nomeDaReserva: string }, gerarId: () => string,
 *           ehLinhaVaziaDaReserva: (lancamento: object) => boolean }} dependencias
 */
export function criarPlanosNosMeses({ repositorio, repositorioDoPlanejamento, hoje, reserva, gerarId, ehLinhaVaziaDaReserva }) {
  function sincronizar() {
    const mesDeHoje = hoje();
    const lancadosPorPlano = agrupar(lancamentosDePlanos(mesDeHoje), ({ lancamento }) => chaveDoPlano(lancamento.plano));
    const planos = planosComAgenda(repositorioDoPlanejamento.obter(), reserva());
    if (planos.length === 0 && lancadosPorPlano.size === 0) return;
    const previstos = planos.flatMap((plano) => {
      const lancados = lancadosPorPlano.get(chaveDoPlano(plano)) ?? [];
      // Os lançamentos novos continuam pagos com a fonte escolhida no último.
      const fonte = lancados.at(-1)?.lancamento.fonte;
      return cronogramaDoPlano(plano, { hoje: mesDeHoje, lancados }).map((previsto) => ({ ...previsto, plano, fonte }));
    });
    criarAnosProximos(previstos, mesDeHoje);
    gravarNosAnosSalvos(previstos, mesDeHoje);
  }

  function lancamentosDePlanos(mesDeHoje) {
    return anosLegiveis(mesDeHoje.ano - ANOS_PROCURADOS.antesDeHoje, mesDeHoje.ano + ANOS_PROCURADOS.depoisDeHoje)
      .flatMap(({ ano, meses }) => meses.flatMap((lancamentos, mes) => lancamentos
        .filter(({ plano }) => plano !== undefined)
        .map((lancamento) => ({ ano, mes, lancamento }))));
  }

  /** Ano ilegível fica de fora: a tela do mês já oferece recomeçar só ele. */
  function anosLegiveis(primeiroAno, ultimoAno) {
    return repositorio.anosSalvosEntre(primeiroAno, ultimoAno).flatMap((ano) => {
      try {
        return [{ ano, meses: repositorio.obterAno(ano) }];
      } catch (erro) {
        if (!(erro instanceof ErroAnoCorrompido)) throw erro;
        return [];
      }
    });
  }

  function criarAnosProximos(previstos, mesDeHoje) {
    const ultimoMes = deslocarMes(mesDeHoje, MESES_LANCADOS_ADIANTE);
    const anos = new Set(previstos.filter((previsto) => !ehMesPosterior(previsto, ultimoMes)).map(({ ano }) => ano));
    for (const ano of anos) if (!repositorio.existeAnoSalvo(ano)) repositorio.obterAno(ano);
  }

  function gravarNosAnosSalvos(previstos, mesDeHoje) {
    const previstosPorMes = agrupar(previstos, chaveDoMes);
    for (const { ano, meses } of anosLegiveis(mesDeHoje.ano, mesDeHoje.ano + ANOS_PROCURADOS.depoisDeHoje)) {
      const novos = meses.map((lancamentos, mes) => (ehMesPosterior(mesDeHoje, { ano, mes }) ? lancamentos
        : aplicarPlanosAoMes(lancamentos, previstosPorMes.get(chaveDoMes({ ano, mes })) ?? [], { mes: { ano, mes }, gerarId, ehLinhaVaziaDaReserva })));
      if (novos.some((lancamentos, mes) => lancamentos !== meses[mes])) repositorio.salvarAno(ano, novos);
    }
  }

  /** @returns {object} o lançamento com a marca nova; o plano dele, se houver, já fica salvo com o pagamento */
  function marcarPagamento(lancamento, pago) {
    const atual = repositorioDoPlanejamento.obter();
    const { planejamento, lancamento: marcado } = (pago ? registrarPagamento : desfazerPagamento)(atual, lancamento);
    if (planejamento !== atual) repositorioDoPlanejamento.salvar(planejamento);
    return marcado;
  }

  /** O que a pessoa muda num lançamento já pago vale também para o plano: o pagamento é refeito com o valor novo. */
  function alterarAMao(lancamento, alteracoes) {
    const marcadas = comMarcaDeAjuste(lancamento, alteracoes);
    if (!lancamento.plano || !lancamento.pago) return marcadas;
    const reaberto = marcarPagamento(lancamento, false);
    return marcarPagamento({ ...reaberto, ...comMarcaDeAjuste(reaberto, alteracoes) }, true);
  }

  /** Excluir um lançamento de plano: o mês é pulado e, se ele estava pago, o valor volta a faltar. */
  function pularMes(lancamento, mes) {
    const { plano } = marcarPagamento(lancamento, false);
    repositorioDoPlanejamento.salvar(pularMesDoPlano(repositorioDoPlanejamento.obter(), plano, mes));
  }

  /**
   * De onde parte a conta "guarde tanto por mês": o primeiro mês, de hoje em diante, em que o objetivo ainda tem o que
   * guardar, e quanto já foi guardado nele (uma das quinzenas pode estar paga).
   */
  function partidaDoObjetivo({ id, agenda, prazo }) {
    const mesDeHoje = hoje();
    const semNadaGuardado = { mes: mesDeHoje, guardadoNoMesCentavos: 0 };
    if (!agenda) return semNadaGuardado;
    const chave = chaveDoPlano({ tipo: TIPO_DE_PLANO.OBJETIVO, id });
    const pagosEm = ({ ano, mes }) => repositorio.obterMesSalvo(ano, mes)
      .filter(({ plano, pago }) => pago && plano !== undefined && chaveDoPlano(plano) === chave)
      .map((lancamento) => ({ ano, mes, lancamento }));
    let mes = ehMesPosterior(agenda.inicio, mesDeHoje) ? agenda.inicio : mesDeHoje;
    while (!ehMesPosterior(mes, prazo) && !temVezLivreNoMes(agenda, pagosEm(mes), mes)) mes = deslocarMes(mes, 1);
    if (ehMesPosterior(mes, prazo)) return semNadaGuardado;
    return { mes, guardadoNoMesCentavos: pagosEm(mes).reduce((soma, { lancamento }) => soma + lancamento.valorCentavos, 0) };
  }

  /**
   * Já existe, num dos 12 meses a partir do início, um gasto com esse nome que não veio de um plano?
   * É a parcela que a pessoa já lançava à mão ou como conta fixa, e que passaria a contar duas vezes.
   */
  function haGastoComONome(nome, inicio) {
    const comparavel = (texto) => texto.trim().toLocaleLowerCase();
    return Array.from({ length: MESES_NO_ANO }, (_, indice) => deslocarMes(inicio, indice))
      .some(({ ano, mes }) => repositorio.obterMesSalvo(ano, mes).some((lancamento) => lancamento.tipo === TIPO.DESPESA
        && lancamento.plano === undefined && lancamento.valorCentavos > 0 && comparavel(lancamento.descricao) === comparavel(nome)));
  }

  return { sincronizar, marcarPagamento, alterarAMao, pularMes, partidaDoObjetivo, haGastoComONome };
}

function agrupar(itens, chaveDe) {
  const grupos = new Map();
  for (const item of itens) grupos.set(chaveDe(item), [...(grupos.get(chaveDe(item)) ?? []), item]);
  return grupos;
}
