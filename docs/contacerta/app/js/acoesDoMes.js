import {
  MESES_NO_ANO, adicionarLancamento, alterarLancamento, categorizarGastosSemCategoria, copiarLancamentosParaMes,
  criarLancamento, diaSugerido, ehMesPosterior, mesclarCopiaNoDestino, mesesSeguintes, parcelarCompra, removerLancamento, repetirNosMesesSeguintes,
  trocarFonteDaMesmaConta,
} from './dominio/orcamento.js';

const MESES_OFERECIDOS_NA_COPIA = 12;
/** A conta fixa marcada como "repete todo mês" vai para os 11 meses seguintes (um ano, contando o de hoje). */
const MESES_DA_RECORRENCIA = 11;
/** Até onde procurar, nos anos já salvos, as outras vezes de uma conta que trocou de fonte. */
const ANOS_DA_TROCA_DE_FONTE = 100;

/** Sem planejamento ligado (nos testes de uma ação só), os lançamentos não têm plano para acompanhar. */
const SEM_PLANOS = Object.freeze({
  marcarPagamento: (lancamento, pago) => criarLancamento({ ...lancamento, pago }),
  pularMes: () => {},
  alterarAMao: (lancamento, alteracoes) => alteracoes,
});

/**
 * O que a pessoa faz com os lançamentos do mês aberto: incluir, alterar, categorizar, marcar como pago, excluir e copiar.
 * Cada ação salva e pede para a tela se redesenhar; erros de armazenamento são tratados por quem chama.
 * Lançamentos do planejamento avisam `planos`: o pagamento mexe no plano, excluir pula só aquele mês e o que for
 * mudado à mão não é recalculado.
 * `hoje()` dá o dia sugerido para o lançamento novo.
 * `incluirFonte(nome)` cria a fonte de recebimento digitada junto com o lançamento e devolve o id dela.
 * `aoLerCupom` é chamado quando a pessoa escolhe "Ler cupom fiscal" na janela de novo gasto.
 */
export function criarAcoesDoMes({
  repositorio, mesAberto, hoje, local, gerarId, dialogoLancamento, seletorDeCategoria, dialogoFonte, incluirFonte, dialogoCopia, confirmacao, aviso,
  aoSalvar, aoDigitarValor, aoLerCupom, planos = SEM_PLANOS,
}) {
  function lancamentosDoMes() {
    const { ano, mes } = mesAberto();
    return repositorio.obterMes(ano, mes);
  }

  function salvarMes(lancamentos) {
    const { ano, mes } = mesAberto();
    repositorio.salvarMes(ano, mes, lancamentos);
  }

  function acharNoMes(id) {
    return lancamentosDoMes().find((item) => item.id === id);
  }

  function alterarAMao(id, alteracoes) {
    return alterarLancamento(lancamentosDoMes(), id, planos.alterarAMao(acharNoMes(id), alteracoes));
  }

  /** Durante a digitação só os totais mudam, para o campo em edição não perder o foco. */
  function alterarValor(id, valorCentavos) {
    const lancamentos = alterarAMao(id, { valorCentavos });
    salvarMes(lancamentos);
    aoDigitarValor(lancamentos);
  }

  /** Descrição apagada não é aceita: a tela volta a mostrar a descrição salva. */
  function alterarDescricao(id, descricao) {
    if (descricao.trim() !== '') salvarMes(alterarAMao(id, { descricao: descricao.trim() }));
    aoSalvar();
  }

  function marcarPagamento(id, pago) {
    marcarPagamentoEm(mesAberto(), id, pago);
  }

  /** Marca uma conta de outro mês (as atrasadas de meses anteriores aparecem no mês de hoje). */
  function marcarPagamentoEm({ ano, mes }, id, pago) {
    const lancamentos = repositorio.obterMes(ano, mes);
    const marcado = planos.marcarPagamento(lancamentos.find((item) => item.id === id), pago);
    repositorio.salvarMes(ano, mes, alterarLancamento(lancamentos, id, marcado));
    aoSalvar();
  }

  /**
   * Troca a categoria de um gasto. A categoria escolhida vale também para os gastos de mesma descrição
   * que ainda não têm categoria, em todos os meses do ano: a pessoa escolhe uma vez, não doze.
   */
  async function categorizar(id) {
    const gasto = acharNoMes(id);
    const titulo = local.t('categoria.de', { descricao: gasto.descricao });
    const escolha = await seletorDeCategoria.escolher(gasto.categoria, { titulo });
    if (!escolha) return;
    salvarMes(alterarLancamento(lancamentosDoMes(), id, { categoria: escolha.categoria }));
    const outrosCategorizados = escolha.categoria ? categorizarIguaisNoAno(gasto.descricao, escolha.categoria) : 0;
    if (outrosCategorizados > 0) aviso.mostrar(local.t('categoria.aplicadaAosIguais', { n: outrosCategorizados }));
    aoSalvar();
  }

  /** @returns {number} quantos gastos receberam a categoria */
  function categorizarIguaisNoAno(descricao, categoria) {
    const { ano } = mesAberto();
    let categorizados = 0;
    for (let mes = 0; mes < MESES_NO_ANO; mes += 1) {
      const antes = repositorio.obterMes(ano, mes);
      const depois = categorizarGastosSemCategoria(antes, descricao, categoria);
      const mudaram = depois.filter((lancamento, indice) => lancamento !== antes[indice]).length;
      if (mudaram > 0) repositorio.salvarMes(ano, mes, depois);
      categorizados += mudaram;
    }
    return categorizados;
  }

  /** De onde veio o recebimento ou com qual fonte o gasto é pago; se a pessoa quiser, também nos próximos meses. */
  async function trocarFonte(id) {
    const lancamento = acharNoMes(id);
    const escolha = await dialogoFonte.abrir(lancamento);
    if (!escolha) return;
    const { fonte, nosProximosMeses } = escolha;
    salvarMes(alterarLancamento(lancamentosDoMes(), id, { fonte }));
    const outrosTrocados = nosProximosMeses ? trocarFonteNosProximosMeses(lancamento, fonte) : 0;
    if (outrosTrocados > 0) aviso.mostrar(local.t('fontes.aplicadaAosProximos', { n: outrosTrocados }));
    aoSalvar();
  }

  /** @returns {number} quantos lançamentos trocaram de fonte */
  function trocarFonteNosProximosMeses(modelo, fonte) {
    const aberto = mesAberto();
    let trocados = 0;
    for (const ano of repositorio.anosSalvosEntre(aberto.ano, aberto.ano + ANOS_DA_TROCA_DE_FONTE)) {
      const meses = repositorio.obterAno(ano);
      const depois = meses.map((lancamentos, mes) =>
        (ehMesPosterior({ ano, mes }, aberto) ? trocarFonteDaMesmaConta(lancamentos, modelo, fonte) : lancamentos));
      const antes = meses.flat();
      const mudaram = depois.flat().filter((lancamento, indice) => lancamento !== antes[indice]).length;
      if (mudaram > 0) repositorio.salvarAno(ano, depois);
      trocados += mudaram;
    }
    return trocados;
  }

  async function excluir(id) {
    const lancamento = acharNoMes(id);
    const confirmou = await confirmacao.perguntar({
      texto: local.t(lancamento.plano ? 'lancamento.confirmarExclusaoDoPlano' : 'lancamento.confirmarExclusao', { descricao: lancamento.descricao }),
      rotuloDeConfirmar: local.t('confirmacao.excluir'),
    });
    if (!confirmou) return;
    if (lancamento.plano) planos.pularMes(lancamento, mesAberto());
    salvarMes(removerLancamento(lancamentosDoMes(), id));
    aoSalvar();
  }

  /**
   * @param {{ primeiroDia: number, ultimoDia: number }} intervalo dias do período onde o botão foi tocado
   * Gasto parcelado (2 ou mais parcelas) entra com uma parcela em cada mês, a partir deste.
   * "Repete todo mês" leva a conta para os meses seguintes sem mexer no que já está lançado neles.
   */
  async function incluir(tipo, intervalo) {
    const digitado = await dialogoLancamento.abrir({
      tipo, intervalo, diaSugerido: diaSugerido({ mesAberto: mesAberto(), intervalo, hoje: hoje() }),
    });
    if (!digitado) return;
    if (digitado.lerCupom) return aoLerCupom();
    const { parcelas = 1, repetir = false, novaFonte, ...dados } = digitado;
    if (novaFonte) dados.fonte = incluirFonte(novaFonte);
    const dia = Math.min(Math.max(dados.dia, intervalo.primeiroDia), intervalo.ultimoDia);
    if (parcelas > 1) return incluirParcelado({ ...dados, dia }, parcelas);
    const lancamento = criarLancamento({ ...dados, dia, tipo, id: gerarId(), ...(repetir ? { recorrencia: gerarId() } : {}) });
    salvarMes(adicionarLancamento(lancamentosDoMes(), lancamento));
    if (repetir) repetirConta(lancamento);
    aoSalvar();
  }

  function incluirParcelado(dados, parcelas) {
    const parcelasDaCompra = parcelarCompra({
      descricao: dados.descricao,
      valorDaParcelaCentavos: dados.valorCentavos,
      parcelas,
      dia: dados.dia,
      categoria: dados.categoria,
      fonte: dados.fonte,
      mesInicial: mesAberto(),
      gerarId,
    });
    for (const { ano, mes, lancamento } of parcelasDaCompra) {
      repositorio.salvarMes(ano, mes, adicionarLancamento(repositorio.obterMes(ano, mes), lancamento));
    }
    aviso.mostrar(local.t('parcelas.lancadas', { n: parcelas }));
    aoSalvar();
  }

  function repetirConta(lancamento) {
    const meses = repetirNosMesesSeguintes(lancamento, {
      mesDeOrigem: mesAberto(),
      meses: MESES_DA_RECORRENCIA,
      lancamentosDoMes: ({ ano, mes }) => repositorio.obterMes(ano, mes),
      gerarId,
    });
    for (const { ano, mes, lancamentos } of meses) repositorio.salvarMes(ano, mes, lancamentos);
    aviso.mostrar(local.t('recorrencia.lancada', { n: meses.length }));
  }

  /** Por padrão, marca os meses que faltam no ano; os do ano seguinte ficam disponíveis, desmarcados. */
  async function copiarParaMesesSeguintes() {
    const origem = mesAberto();
    const opcoes = mesesSeguintes(origem, MESES_OFERECIDOS_NA_COPIA)
      .map((destino) => ({ ...destino, marcado: destino.ano === origem.ano }));
    const destinos = await dialogoCopia.abrir({ origem, opcoes });
    if (!destinos) return;

    const lancamentosDaOrigem = lancamentosDoMes();
    for (const destino of destinos) {
      const copias = copiarLancamentosParaMes(lancamentosDaOrigem, { origem, destino, gerarId });
      repositorio.salvarMes(destino.ano, destino.mes, mesclarCopiaNoDestino(repositorio.obterMes(destino.ano, destino.mes), copias));
    }
    aviso.mostrar(local.t('copia.concluida', { n: destinos.length }));
    aoSalvar();
  }

  return {
    lancamentosDoMes, alterarValor, alterarDescricao, categorizar, trocarFonte, marcarPagamento, marcarPagamentoEm, excluir, incluir, copiarParaMesesSeguintes,
  };
}
