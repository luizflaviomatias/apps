const DURACAO_DO_AVISO_MS = 3500;
/** Com botão, a pessoa precisa de tempo para ler e tocar. */
const DURACAO_COM_BOTAO_MS = 8000;

/** Mensagem curta que some sozinha (ex.: "3 meses receberam a cópia"), com um botão opcional (ex.: "Desfazer"). */
export function criarAviso(elemento) {
  let temporizador;
  let avisoNaTela;

  /**
   * @param {string} texto
   * @param {{ rotulo: string, aoTocar: () => void }} [botao]
   * @returns {() => void} esconde este aviso, se ele ainda estiver na tela
   */
  function mostrar(texto, botao) {
    clearTimeout(temporizador);
    const esteAviso = {};
    avisoNaTela = esteAviso;
    const esconder = () => { if (avisoNaTela === esteAviso) elemento.hidden = true; };
    elemento.textContent = texto;
    if (botao) elemento.append(criarBotao(botao, esconder));
    elemento.hidden = false;
    temporizador = setTimeout(esconder, botao ? DURACAO_COM_BOTAO_MS : DURACAO_DO_AVISO_MS);
    return esconder;
  }

  return { mostrar };
}

function criarBotao({ rotulo, aoTocar }, esconder) {
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = 'aviso__botao';
  botao.textContent = rotulo;
  botao.addEventListener('click', () => { esconder(); aoTocar(); });
  return botao;
}
