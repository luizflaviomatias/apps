// Adaptador dos arquivos de backup no aparelho: o resto do app fala só com estas funções.
// - Filesystem (@capacitor/filesystem): grava na pasta interna do app (files/backup no Android), a única
//   que o Backup do Google leva para a conta da pessoa (regras em android/app/src/main/res/xml);
// - Share (@capacitor/share): abre o "compartilhar" do celular com o arquivo exportado;
// - ConfiguracoesDoBackup (plugin do próprio app, no Android): abre a tela de backup do Android.

/** Pasta interna do app (files/ no Android), que o Backup do Google copia. */
const PASTA_DO_APP = 'DATA';
/** Pasta temporária: o arquivo exportado não precisa ficar guardado nem ir para o Backup do Google. */
const PASTA_TEMPORARIA = 'CACHE';
const TEXTO = 'utf8';

export const ARQUIVOS = Object.freeze({
  atual: 'backup/contacerta-backup.json',
  anterior: 'backup/contacerta-backup-anterior.json',
  identidade: 'backup/contacerta-identidade.json',
  antesDaRestauracao: 'backup/contacerta-antes-da-restauracao.json',
});

/**
 * @param {{ sistemaDeArquivos: object, compartilhamento?: object, configuracoesDoBackup?: object }} plugins
 */
export function criarArquivosDeBackup({ sistemaDeArquivos, compartilhamento, configuracoesDoBackup }) {
  async function gravar(caminho, texto, directory = PASTA_DO_APP) {
    await sistemaDeArquivos.writeFile({ path: caminho, data: texto, directory, encoding: TEXTO, recursive: true });
  }

  /** Arquivo que ainda não existe devolve undefined: é o normal num aparelho que nunca fez backup. */
  async function ler(caminho) {
    try {
      return (await sistemaDeArquivos.readFile({ path: caminho, directory: PASTA_DO_APP, encoding: TEXTO })).data;
    } catch {
      return undefined;
    }
  }

  async function apagarSeExistir(caminho) {
    try {
      await sistemaDeArquivos.deleteFile({ path: caminho, directory: PASTA_DO_APP });
    } catch { /* não existia */ }
  }

  /** O atual vira o anterior antes de gravar o novo: se a gravação for interrompida, o anterior continua inteiro. */
  async function gravarBackup(texto) {
    if ((await ler(ARQUIVOS.atual)) !== undefined) {
      await apagarSeExistir(ARQUIVOS.anterior);
      await sistemaDeArquivos.rename({ from: ARQUIVOS.atual, to: ARQUIVOS.anterior, directory: PASTA_DO_APP, toDirectory: PASTA_DO_APP });
    }
    await gravar(ARQUIVOS.atual, texto);
  }

  async function compartilhar({ texto, nomeDoArquivo, titulo }) {
    await gravar(nomeDoArquivo, texto, PASTA_TEMPORARIA);
    const { uri } = await sistemaDeArquivos.getUri({ path: nomeDoArquivo, directory: PASTA_TEMPORARIA });
    await compartilhamento.share({ title: titulo, dialogTitle: titulo, files: [uri] });
  }

  return {
    gravarBackup,
    lerBackup: () => ler(ARQUIVOS.atual),
    lerBackupAnterior: () => ler(ARQUIVOS.anterior),
    gravarIdentidade: (texto) => gravar(ARQUIVOS.identidade, texto),
    lerIdentidade: () => ler(ARQUIVOS.identidade),
    gravarAntesDaRestauracao: (texto) => gravar(ARQUIVOS.antesDaRestauracao, texto),
    podeCompartilhar: Boolean(compartilhamento),
    compartilhar,
    podeAbrirConfiguracoes: Boolean(configuracoesDoBackup),
    abrirConfiguracoesDoBackup: () => configuracoesDoBackup.abrir(),
  };
}

/** Só no app instalado com o plugin de arquivos (APK 3.15.0 em diante); no navegador não há backup automático. */
export function obterPluginsDoBackup() {
  const capacitor = window.Capacitor;
  if (!capacitor?.isNativePlatform?.()) return undefined;
  const { Filesystem: sistemaDeArquivos, Share: compartilhamento, ConfiguracoesDoBackup: configuracoesDoBackup } = capacitor.Plugins ?? {};
  if (!sistemaDeArquivos) return undefined;
  return { sistemaDeArquivos, compartilhamento, configuracoesDoBackup };
}
