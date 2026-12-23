// Adaptador do plugin AvisoDeVersao (do próprio app, no Android): o resto do app fala só com estas funções.
// Com o app fechado, o Android lê o anúncio a cada poucas horas e avisa quando há novidade (ver VerificadorDeVersao.java).

/** Fica no texto entregue ao Android, que troca pela versão encontrada. */
const LUGAR_DA_VERSAO = '{versao}';

/** @param {object} plugin `window.Capacitor.Plugins.AvisoDeVersao` */
export function criarAvisoDeVersaoNativo(plugin, { endereco, versaoEmUso, local }) {
  return {
    /** Chamado a cada abertura e troca de idioma: a versão em uso e os textos precisam estar em dia. */
    configurar: async (ligado) => {
      if (!ligado) return plugin.desligar();
      return plugin.ligar({
        endereco,
        versaoEmUso,
        titulo: local.t('avisoDeVersao.titulo', { versao: LUGAR_DA_VERSAO }),
        texto: local.t('avisoDeVersao.texto'),
        nomeDoCanal: local.t('avisoDeVersao.canal'),
      });
    },
  };
}

/** Só no app Android com o APK 3.21.0 ou mais novo; nos outros, a opção nem aparece no menu. */
export function obterPluginDoAvisoDeVersao() {
  const capacitor = window.Capacitor;
  if (!capacitor?.isNativePlatform?.()) return undefined;
  return capacitor.Plugins?.AvisoDeVersao;
}
