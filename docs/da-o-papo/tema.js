// Tema claro ou escuro. Carrega no <head>, sem "defer": aplica a escolha salva antes de desenhar a página, para não piscar.
(function () {
  const CHAVE = 'tema';
  const raiz = document.documentElement;

  function lerTemaSalvo() {
    try { return localStorage.getItem(CHAVE); } catch { return null; }
  }
  function salvarTema(tema) {
    try { localStorage.setItem(CHAVE, tema); } catch { /* Sem armazenamento: o tema vale só nesta visita. */ }
  }
  function estaEscuro() {
    if (raiz.dataset.tema) return raiz.dataset.tema === 'escuro';
    return matchMedia('(prefers-color-scheme: dark)').matches;
  }
  function ligarBotao() {
    const botao = document.getElementById('temaBtn');
    const atualizarRotulo = () => { botao.textContent = estaEscuro() ? '☀️ Claro' : '🌙 Escuro'; };
    botao.addEventListener('click', () => {
      raiz.dataset.tema = estaEscuro() ? 'claro' : 'escuro';
      salvarTema(raiz.dataset.tema);
      atualizarRotulo();
    });
    atualizarRotulo();
  }

  const temaSalvo = lerTemaSalvo();
  if (temaSalvo) raiz.dataset.tema = temaSalvo;
  document.addEventListener('DOMContentLoaded', ligarBotao);
})();
