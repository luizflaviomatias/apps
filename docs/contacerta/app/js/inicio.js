// Primeiro passo da abertura: no celular novo (app vazio, com o arquivo trazido pelo Backup do Google),
// restaura os dados antes de o app montar as telas e só então carrega o app.
import { obterArmazenamentoDoAparelho } from './ambiente.js';
import { criarBackupDoApp } from './backupDoApp.js';
import { criarArquivosDeBackup, obterPluginsDoBackup } from './plataforma/arquivosDeBackup.js';
import { VERSAO_DO_APP } from './versao.js';

/** Restauração com problema nunca impede o app de abrir: os dados do aparelho continuam como estão. */
async function restaurarSeForCelularNovo() {
  const plugins = obterPluginsDoBackup();
  if (!plugins) return;
  try {
    const backup = criarBackupDoApp({
      armazenamento: obterArmazenamentoDoAparelho(), arquivos: criarArquivosDeBackup(plugins), versaoDoApp: VERSAO_DO_APP,
    });
    if (await backup.restaurarNaAbertura()) cobrirSeOBloqueioVoltouLigado();
  } catch (erro) {
    console.warn('Backup não restaurado na abertura.', erro);
  }
}

/** O script do <head> já rodou sem as preferências restauradas: com o bloqueio ligado, o app nasce coberto. */
function cobrirSeOBloqueioVoltouLigado() {
  try {
    if (JSON.parse(localStorage.getItem('contacerta:preferencias'))?.bloqueio === 'ligado') document.documentElement.dataset.bloqueado = '';
  } catch { /* preferências ilegíveis: o app recomeça com as padrão */ }
}

// Sem "await" no nível do módulo: o WebView de celulares mais antigos não o entende.
restaurarSeForCelularNovo().then(() => import('./app.js'));
