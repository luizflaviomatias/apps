/** Aba de cada tela que aparece na barra; as que faltam aqui (tarefas, relatórios, cadastros) são abertas por "Mais". */
const ABA_DA_TELA = Object.freeze({
  mes: 'mes', contas: 'contas',
  planos: 'planos', reserva: 'planos', tetos: 'planos', dividas: 'planos', objetivos: 'planos',
});
const ABA_DO_MENU = 'mais';
/** Antes de entrar no app, não há para onde navegar. */
const TELAS_SEM_BARRA = Object.freeze(['assinatura', 'boas-vindas']);

/** Quanto a área visível precisa encolher, em pixels, para ser o teclado (e não a barra do navegador). */
const ALTURA_MINIMA_DO_TECLADO = 150;

/** Barra fixa embaixo: Mês, Contas, novo gasto (+), Planos e Mais (o menu, aberto pelo `menuLateral`). */
export function criarBarraInferior(barra, { aoEscolherTela, aoLancarGasto }) {
  barra.addEventListener('click', (evento) => {
    if (evento.target.closest('[data-acao="lancar-gasto"]')) return aoLancarGasto();
    const aba = evento.target.closest('[data-tela]');
    if (aba) aoEscolherTela(aba.dataset.tela);
  });

  function marcarTelaAtual(nome) {
    barra.hidden = TELAS_SEM_BARRA.includes(nome);
    const abaAtual = ABA_DA_TELA[nome] ?? ABA_DO_MENU;
    for (const aba of barra.querySelectorAll('[data-aba]')) aba.toggleAttribute('aria-current', aba.dataset.aba === abaAtual);
  }

  return { marcarTelaAtual };
}

/**
 * Em alguns aparelhos o teclado encolhe a página, e a barra subiria com ela, cobrindo o que se digita: ali ela sai de
 * cena até o teclado fechar. Nos outros, o teclado passa por cima da página e já cobre a barra.
 * @param {VisualViewport} areaVisivel
 */
export function esconderBarraComTeclado(barra, areaVisivel) {
  let semTeclado = { largura: areaVisivel.width, altura: areaVisivel.height };
  areaVisivel.addEventListener('resize', () => {
    const { width: largura, height: altura } = areaVisivel;
    const girou = largura !== semTeclado.largura;
    if (girou || altura > semTeclado.altura) semTeclado = { largura, altura };
    barra.classList.toggle('barra-inferior--com-teclado', semTeclado.altura - altura >= ALTURA_MINIMA_DO_TECLADO);
  });
}
