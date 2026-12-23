import {
  alterarReserva, criarAgenda, definirTeto, removerDivida, removerObjetivo, salvarDivida, salvarObjetivo,
} from './dominio/planejamento.js';

/**
 * O que a pessoa faz na tela Planejamento: reserva, tetos, objetivos e dívidas.
 * Cada ação salva e avisa `aoSalvar`, que põe os planos nos meses e redesenha a tela; erros de armazenamento são tratados por quem chama.
 */
export function criarAcoesDoPlanejamento({ repositorio, gerarId, local, confirmacao, aviso, aoSalvar, haGastoComONome = () => false }) {
  function salvar(novo, chaveDoAviso) {
    repositorio.salvar(novo);
    if (chaveDoAviso) aviso.mostrar(local.t(chaveDoAviso));
    aoSalvar();
  }

  /** Dívida ou objetivo com o mesmo nome de um gasto já lançado: avisa, porque ele passaria a contar duas vezes. */
  function salvarPlano(novo, { nome, agenda }, chaveDoAviso) {
    const nomeRepetido = haGastoComONome(nome, agenda.inicio);
    salvar(novo, nomeRepetido ? undefined : chaveDoAviso);
    if (nomeRepetido) aviso.mostrar(local.t('planos.nomeRepetido', { nome }));
  }

  /** @param {{ saldoCentavos: number, mesesDeMeta: number, agenda?: object }} reserva sem agenda, ela sai dos meses */
  function salvarReserva({ agenda, ...reserva }) {
    const atual = repositorio.obter();
    salvar(alterarReserva(atual, {
      ...reserva, agenda: agenda ? criarAgenda(agenda, atual.reserva.agenda) : null,
    }), 'planejamento.salvo');
  }

  /** @param {Record<string, number>} tetosPorCategoria zero tira o teto da categoria */
  function salvarTetos(tetosPorCategoria) {
    const novo = Object.entries(tetosPorCategoria)
      .reduce((planejamento, [categoria, centavos]) => definirTeto(planejamento, categoria, centavos), repositorio.obter());
    salvar(novo, 'planejamento.salvo');
  }

  function incluirObjetivo(objetivo) {
    const novo = { ...objetivo, id: gerarId(), agenda: criarAgenda(objetivo.agenda) };
    salvarPlano(salvarObjetivo(repositorio.obter(), novo), novo, 'objetivos.incluido');
  }

  function alterarObjetivo(id, dados) {
    const atual = repositorio.obter().objetivos.find((objetivo) => objetivo.id === id);
    if (!atual) return;
    const novo = { ...atual, ...dados, agenda: criarAgenda(dados.agenda, atual.agenda) };
    salvarPlano(salvarObjetivo(repositorio.obter(), novo), novo, 'planejamento.salvo');
  }

  function atualizarObjetivo(id, guardadoCentavos) {
    const atual = repositorio.obter().objetivos.find((objetivo) => objetivo.id === id);
    if (atual) salvar(salvarObjetivo(repositorio.obter(), { ...atual, guardadoCentavos }));
  }

  async function excluirObjetivo(id) {
    const objetivo = repositorio.obter().objetivos.find((item) => item.id === id);
    if (!objetivo || !(await confirmar(objetivo.nome))) return;
    salvar(removerObjetivo(repositorio.obter(), id));
  }

  function incluirDivida(divida) {
    const nova = { ...divida, id: gerarId(), agenda: criarAgenda(divida.agenda) };
    salvarPlano(salvarDivida(repositorio.obter(), nova), nova, 'dividas.incluida');
  }

  function alterarDivida(id, dados) {
    const atual = repositorio.obter().dividas.find((divida) => divida.id === id);
    if (!atual) return;
    const nova = { ...atual, ...dados, agenda: criarAgenda(dados.agenda, atual.agenda) };
    salvarPlano(salvarDivida(repositorio.obter(), nova), nova, 'planejamento.salvo');
  }

  async function excluirDivida(id) {
    const divida = repositorio.obter().dividas.find((item) => item.id === id);
    if (!divida || !(await confirmar(divida.nome))) return;
    salvar(removerDivida(repositorio.obter(), id));
  }

  function confirmar(descricao) {
    return confirmacao.perguntar({
      texto: local.t('planos.confirmarExclusao', { nome: descricao }),
      rotuloDeConfirmar: local.t('confirmacao.excluir'),
    });
  }

  return {
    planejamento: () => repositorio.obter(),
    salvarReserva, salvarTetos, incluirObjetivo, alterarObjetivo, atualizarObjetivo, excluirObjetivo,
    incluirDivida, alterarDivida, excluirDivida,
  };
}
