// O que o botão (ou gesto) Voltar do Android faz: desfaz um passo por vez, como nos outros apps.

/**
 * Trata um toque em Voltar. Vale o primeiro passo que houver para desfazer: a lista de idiomas aberta, a janela
 * (ou o menu) de cima, a tela aberta. Sem nada para desfazer, ou com o app bloqueado, o app vai para segundo plano.
 * @param {{ estaBloqueado: () => boolean, seletorDeIdioma: { fecharLista: () => boolean },
 *           navegacao: { voltar: () => boolean }, minimizar: () => void, pagina?: Document }} dependencias
 */
export function criarBotaoVoltar({ estaBloqueado, seletorDeIdioma, navegacao, minimizar, pagina = document }) {
  return function voltar() {
    if (estaBloqueado()) return minimizar();
    const desfezAlgo = seletorDeIdioma.fecharLista() || cancelarJanelaDeCima(pagina) || navegacao.voltar();
    if (!desfezAlgo) minimizar();
  };
}

/**
 * Fecha a janela como a tecla Esc fecharia: o evento `cancel` avisa quem a abriu de que a pessoa desistiu.
 * No index.html, as janelas que abrem por cima de outra vêm depois dela; por isso a última aberta é a de cima.
 */
function cancelarJanelaDeCima(pagina) {
  const janela = [...pagina.querySelectorAll('dialog[open]')].at(-1);
  if (!janela) return false;
  janela.dispatchEvent(new pagina.defaultView.Event('cancel'));
  janela.close();
  return true;
}
