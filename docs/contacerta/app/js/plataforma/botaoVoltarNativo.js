// Adaptador do botão (ou gesto) Voltar do Android, pelo plugin App (@capacitor/app).
// Sem quem o escute, o plugin não faz nada: nem volta, nem sai do app.

/** @param {{ addListener: Function, minimizeApp: () => Promise<void> }} app */
export function criarBotaoVoltarNativo(app) {
  return {
    aoVoltar: (tratar) => { app.addListener('backButton', tratar); },
    /** O app vai para segundo plano sem fechar, e volta de onde estava. */
    minimizar: () => { app.minimizeApp().catch((erro) => console.warn('App não minimizado.', erro)); },
  };
}

/** Só no Android: o iPhone não tem botão Voltar, e no navegador quem volta é o próprio navegador. */
export function obterPluginDoBotaoVoltar() {
  const capacitor = window.Capacitor;
  return capacitor?.getPlatform?.() === 'android' ? capacitor.Plugins?.App : undefined;
}
