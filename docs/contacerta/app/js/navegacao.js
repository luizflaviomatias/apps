/**
 * Troca de telas: mostra a seção da tela escolhida, esconde as outras e a redesenha.
 * Enquanto houver uma tela de bloqueio (a da assinatura), qualquer pedido de troca abre ela, venha de onde vier
 * (menu, notificação, botão de voltar).
 * @param {{ telas: Record<string, { renderizar: () => void, aoAbrir?: () => void }>,
 *           secoes: NodeListOf<HTMLElement>, topo: HTMLElement, aoTrocarTela: (nome: string) => void,
 *           telaInicial: string, bloqueadaEm?: string }} dependencias
 *   telaInicial: a do começo; dela não há para onde voltar.
 *   bloqueadaEm: já começa bloqueada nesta tela, sem mostrá-la; o app decide depois de conferir a licença.
 */
export function criarNavegacao({ telas, secoes, topo, aoTrocarTela, telaInicial, bloqueadaEm }) {
  let telaAtual;
  let telaDeBloqueio = bloqueadaEm;
  /** Telas por onde a pessoa passou desde a inicial, da mais antiga à mais recente. */
  let anteriores = [];

  function abrirTela(nomePedido) {
    const nome = telaDeBloqueio ?? nomePedido;
    anteriores = telasAntesDe(nome);
    telaAtual = nome;
    telas[nome].aoAbrir?.();
    for (const secao of secoes) secao.hidden = secao.dataset.telaConteudo !== nome;
    topo.dataset.tela = nome;
    aoTrocarTela(nome);
    renderizarTelaAtual();
    window.scrollTo(0, 0);
  }

  /** Reabrir uma tela do caminho volta até ela, em vez de aumentar o caminho em círculos. */
  function telasAntesDe(nome) {
    if (nome === telaInicial || telaAtual === undefined) return [];
    const caminho = [...anteriores, telaAtual];
    const posicao = caminho.indexOf(nome);
    return posicao === -1 ? caminho : caminho.slice(0, posicao);
  }

  /** @returns {boolean} se havia uma tela anterior para abrir */
  function voltar() {
    if (telaDeBloqueio !== undefined || anteriores.length === 0) return false;
    abrirTela(anteriores.at(-1));
    return true;
  }

  /** Cada tela se redesenha ao abrir e depois de cada mudança, porque o mês pode ter mudado em outra. */
  function renderizarTelaAtual() {
    telas[telaAtual]?.renderizar();
  }

  function bloquearEm(nome) {
    telaDeBloqueio = nome;
    abrirTela(nome);
  }

  function liberarEAbrir(nome) {
    telaDeBloqueio = undefined;
    telaAtual = undefined;
    abrirTela(nome);
  }

  return { abrirTela, voltar, renderizarTelaAtual, bloquearEm, liberarEAbrir };
}
