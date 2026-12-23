const TELA_INICIAL = 'mes';
const INICIO = Object.freeze({ chave: 'rastro.inicio', tela: TELA_INICIAL });

/** Onde cada tela fica no menu: a seção (quando há) e o nome dela, em chaves de texto. */
export const CAMINHO_DAS_TELAS = Object.freeze({
  [TELA_INICIAL]: [],
  tarefas: ['menu.tarefas'],
  reserva: ['menu.planejar', 'reserva.titulo'],
  tetos: ['menu.planejar', 'tetos.titulo'],
  dividas: ['menu.planejar', 'dividas.titulo'],
  objetivos: ['menu.planejar', 'objetivos.titulo'],
  categorias: ['menu.planejar', 'menu.categorias'],
  fontes: ['menu.planejar', 'fontes.titulo'],
  contas: ['menu.relatorios', 'menu.contas'],
  comparacao: ['menu.relatorios', 'menu.comparacao'],
  'por-fonte': ['menu.relatorios', 'menu.porFonte'],
  grafico: ['menu.relatorios', 'menu.grafico'],
  evolucao: ['menu.relatorios', 'menu.evolucao'],
  anual: ['menu.relatorios', 'menu.anual'],
  backup: ['menu.preferencias', 'menu.backup'],
});

/**
 * Rastro da navegação, no topo: "Início › Planejar › Reservas". Só o Início leva a outra tela; a seção é só do menu.
 * Os textos levam `data-i18n`, e por isso acompanham a troca de idioma como o resto da página.
 */
export function criarRastro(elemento, { local, aoEscolherTela }) {
  elemento.addEventListener('click', (evento) => {
    const passo = evento.target.closest('button[data-tela]');
    if (passo) aoEscolherTela(passo.dataset.tela);
  });

  /** Tela sem caminho (assinatura, boas-vindas): o rastro some. */
  function renderizar(tela) {
    const caminho = CAMINHO_DAS_TELAS[tela];
    elemento.hidden = caminho === undefined;
    if (!caminho) return;
    const passos = [INICIO, ...caminho.map((chave) => ({ chave }))];
    elemento.innerHTML = `<ol>${passos.map((passo, posicao) => `<li>${desenhar(passo, posicao === passos.length - 1)}</li>`).join('')}</ol>`;
  }

  function desenhar({ chave, tela }, ehAtual) {
    const texto = `data-i18n="${chave}"`;
    if (ehAtual) return `<span ${texto} aria-current="page">${local.t(chave)}</span>`;
    return tela ? `<button type="button" data-tela="${tela}" ${texto}>${local.t(chave)}</button>` : `<span ${texto}>${local.t(chave)}</span>`;
  }

  return { renderizar };
}
