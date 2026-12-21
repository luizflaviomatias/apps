import {
  alterarReserva, definirTeto, removerDivida, removerObjetivo, salvarDivida, salvarObjetivo,
} from './dominio/planejamento.js';

/**
 * O que a pessoa faz na tela Planejamento: reserva, tetos, objetivos e dívidas.
 * Cada ação salva e pede para a tela se redesenhar; erros de armazenamento são tratados por quem chama.
 */
export function criarAcoesDoPlanejamento({ repositorio, gerarId, local, confirmacao, aviso, aoSalvar }) {
  function salvar(novo, chaveDoAviso) {
    repositorio.salvar(novo);
    if (chaveDoAviso) aviso.mostrar(local.t(chaveDoAviso));
    aoSalvar();
  }

  function salvarReserva(reserva) {
    salvar(alterarReserva(repositorio.obter(), reserva), 'planejamento.salvo');
  }

  /** @param {Record<string, number>} tetosPorCategoria zero tira o teto da categoria */
  function salvarTetos(tetosPorCategoria) {
    const novo = Object.entries(tetosPorCategoria)
      .reduce((planejamento, [categoria, centavos]) => definirTeto(planejamento, categoria, centavos), repositorio.obter());
    salvar(novo, 'planejamento.salvo');
  }

  function incluirObjetivo(objetivo) {
    salvar(salvarObjetivo(repositorio.obter(), { ...objetivo, id: gerarId() }), 'objetivos.incluido');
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
    salvar(salvarDivida(repositorio.obter(), { ...divida, id: gerarId() }), 'dividas.incluida');
  }

  async function excluirDivida(id) {
    const divida = repositorio.obter().dividas.find((item) => item.id === id);
    if (!divida || !(await confirmar(divida.nome))) return;
    salvar(removerDivida(repositorio.obter(), id));
  }

  function confirmar(descricao) {
    return confirmacao.perguntar({
      texto: local.t('lancamento.confirmarExclusao', { descricao }),
      rotuloDeConfirmar: local.t('confirmacao.excluir'),
    });
  }

  return {
    planejamento: () => repositorio.obter(),
    salvarReserva, salvarTetos, incluirObjetivo, atualizarObjetivo, excluirObjetivo, incluirDivida, excluirDivida,
  };
}
