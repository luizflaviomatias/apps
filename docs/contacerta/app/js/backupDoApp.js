// Backup automático: grava o arquivo de backup depois das mudanças, restaura sozinho no celular novo
// e atende o menu Backup (fazer agora, exportar, restaurar de arquivo).
// As regras ficam em dominio/backup.js; os arquivos, no adaptador injetado (plataforma/arquivosDeBackup.js).
import {
  deveRestaurarNaAbertura, entraNoBackup, estaVazio, lerBackup, lerIdentidade, montarBackup, montarIdentidade, planejarRestauracao,
} from './dominio/backup.js';

/** Espera um pouco depois da mudança, para juntar várias (ex.: digitar um valor) numa gravação só. */
const ESPERA_PARA_JUNTAR_MUDANCAS_MS = 3000;
/** Intervalo mínimo entre duas gravações automáticas. */
const INTERVALO_MINIMO_ENTRE_GRAVACOES_MS = 15000;
/** Data do backup restaurado, para a tela avisar a pessoa depois de abrir (e só uma vez). */
const CHAVE_DO_AVISO_DE_RESTAURACAO = 'contacerta:backup:restauradoDe';

/** No navegador, setTimeout chamado como método de outro objeto dá "Illegal invocation": por isso as setas. */
const TEMPORIZADOR_DA_PAGINA = Object.freeze({
  setTimeout: (funcao, espera) => setTimeout(funcao, espera),
  clearTimeout: (id) => clearTimeout(id),
});

/** Todas as entradas do armazenamento (localStorage ou o substituto em memória). */
export function lerEntradas(armazenamento) {
  const entradas = {};
  for (let indice = 0; indice < armazenamento.length; indice++) {
    const chave = armazenamento.key(indice);
    entradas[chave] = armazenamento.getItem(chave);
  }
  return entradas;
}

/**
 * O mesmo armazenamento, que avisa `aoMudar` quando muda algo que entra no backup.
 * Problema no backup nunca impede de salvar: o dado já está gravado quando `aoMudar` é chamado.
 */
export function observarMudancasDoBackup(armazenamento, aoMudar) {
  return {
    getItem: (chave) => armazenamento.getItem(chave),
    setItem: (chave, valor) => {
      armazenamento.setItem(chave, valor);
      if (entraNoBackup(chave)) avisarSemDerrubar(aoMudar);
    },
    removeItem: (chave) => armazenamento.removeItem(chave),
    key: (indice) => armazenamento.key(indice),
    get length() { return armazenamento.length; },
  };
}

function avisarSemDerrubar(aoMudar) {
  try {
    aoMudar();
  } catch (erro) {
    console.warn('Backup automático não agendado.', erro);
  }
}

/**
 * @param {{ armazenamento: Storage, arquivos: ReturnType<import('./plataforma/arquivosDeBackup.js').criarArquivosDeBackup>,
 *           versaoDoApp: string, agora?: () => number,
 *           temporizador?: { setTimeout: typeof setTimeout, clearTimeout: typeof clearTimeout } }} dependencias
 */
export function criarBackupDoApp({
  armazenamento, arquivos, versaoDoApp, agora = Date.now, temporizador = TEMPORIZADOR_DA_PAGINA,
}) {
  let gravacaoAgendada;
  let ultimaGravacaoEm = Number.NEGATIVE_INFINITY;
  /** Gravações uma depois da outra: duas ao mesmo tempo misturariam o "atual" e o "anterior". */
  let filaDeGravacoes = Promise.resolve();

  function origem() {
    return { versaoDoApp, geradoEm: new Date(agora()).toISOString() };
  }

  function textoDoBackup() {
    return JSON.stringify(montarBackup(lerEntradas(armazenamento), origem()));
  }

  /**
   * Grava o backup e a identidade; devolve a data (ISO) do backup gravado. App vazio não grava: não há o que
   * guardar, e assim um celular novo que ainda não restaurou nunca apaga o backup bom trazido pelo Google.
   */
  function gravarAgora() {
    const gravacao = filaDeGravacoes.then(async () => {
      const entradas = lerEntradas(armazenamento);
      if (estaVazio(entradas)) return undefined;
      const dadosDaOrigem = origem();
      ultimaGravacaoEm = agora();
      await arquivos.gravarBackup(JSON.stringify(montarBackup(entradas, dadosDaOrigem)));
      await arquivos.gravarIdentidade(JSON.stringify(montarIdentidade(entradas, dadosDaOrigem)));
      return dadosDaOrigem.geradoEm;
    });
    filaDeGravacoes = gravacao.catch(() => {});
    return gravacao;
  }

  function agendarGravacao() {
    if (gravacaoAgendada !== undefined) return;
    const espera = Math.max(ESPERA_PARA_JUNTAR_MUDANCAS_MS, ultimaGravacaoEm + INTERVALO_MINIMO_ENTRE_GRAVACOES_MS - agora());
    gravacaoAgendada = temporizador.setTimeout(() => {
      gravacaoAgendada = undefined;
      gravarAgora().catch((erro) => console.warn('Backup automático não gravado; tenta de novo na próxima mudança.', erro));
    }, espera);
  }

  /** Ao sair do app, não espera o intervalo: grava o que estiver pendente. */
  async function gravarPendente() {
    if (gravacaoAgendada === undefined) return;
    temporizador.clearTimeout(gravacaoAgendada);
    gravacaoAgendada = undefined;
    await gravarAgora();
  }

  /** O atual; se estiver estragado (gravação interrompida), o anterior. */
  async function lerMelhorBackup() {
    for (const lerArquivo of [arquivos.lerBackup, arquivos.lerBackupAnterior]) {
      const texto = await lerArquivo();
      if (texto === undefined) continue;
      try {
        return lerBackup(texto);
      } catch (erro) {
        console.warn('Arquivo de backup recusado; tenta o anterior.', erro);
      }
    }
    return undefined;
  }

  async function lerIdentidadeGuardada() {
    const texto = await arquivos.lerIdentidade();
    if (texto === undefined) return undefined;
    try {
      return lerIdentidade(texto);
    } catch (erro) {
      console.warn('Identidade do backup recusada; a assinatura não volta sozinha.', erro);
      return undefined;
    }
  }

  function aplicar(backup, identidade) {
    const { gravar, apagar } = planejarRestauracao(lerEntradas(armazenamento), backup, identidade);
    for (const chave of apagar) armazenamento.removeItem(chave);
    for (const [chave, valor] of Object.entries(gravar)) armazenamento.setItem(chave, valor);
    armazenamento.setItem(CHAVE_DO_AVISO_DE_RESTAURACAO, backup.geradoEm);
  }

  /**
   * Celular novo ou app reinstalado: o Backup do Google trouxe o arquivo, mas o app está vazio.
   * Restaura dados e identidade (a assinatura acompanha a pessoa). Devolve se restaurou.
   */
  async function restaurarNaAbertura() {
    if (!estaVazio(lerEntradas(armazenamento))) return false;
    const backup = await lerMelhorBackup();
    if (!backup || !deveRestaurarNaAbertura(lerEntradas(armazenamento), backup)) return false;
    aplicar(backup, await lerIdentidadeGuardada());
    return true;
  }

  /**
   * Arquivo escolhido pela pessoa (sem identidade). Com dados no aparelho, pergunta antes e guarda o que havia
   * num arquivo à parte. Devolve o backup restaurado, ou undefined se a pessoa desistiu.
   * Arquivo que não serve é recusado com ErroBackupRecusado, sem mexer em nada.
   * @param {string} texto
   * @param {(backup: object) => Promise<boolean>} confirmarSubstituicao
   */
  async function restaurarDeArquivo(texto, confirmarSubstituicao) {
    const backup = lerBackup(texto);
    if (!estaVazio(lerEntradas(armazenamento))) {
      if (!(await confirmarSubstituicao(backup))) return undefined;
      await arquivos.gravarAntesDaRestauracao(textoDoBackup());
    }
    aplicar(backup);
    await gravarAgora();
    return backup;
  }

  /** Data (ISO) do backup guardado no aparelho, ou undefined se ainda não houver. */
  async function dataDoUltimoBackup() {
    return (await lerMelhorBackup())?.geradoEm;
  }

  /** Lido uma vez: depois de mostrar o aviso, ele não volta. */
  function retirarAvisoDeRestauracao() {
    const restauradoDe = armazenamento.getItem(CHAVE_DO_AVISO_DE_RESTAURACAO);
    if (restauradoDe !== null) armazenamento.removeItem(CHAVE_DO_AVISO_DE_RESTAURACAO);
    return restauradoDe ?? undefined;
  }

  return {
    agendarGravacao,
    gravarPendente,
    gravarAgora,
    restaurarNaAbertura,
    restaurarDeArquivo,
    /** O arquivo exportado nunca leva a identidade: evita liberar vários celulares com uma assinatura. */
    textoParaExportar: textoDoBackup,
    dataDoUltimoBackup,
    retirarAvisoDeRestauracao,
  };
}
