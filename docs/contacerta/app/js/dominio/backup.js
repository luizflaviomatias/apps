// Regras puras do backup: montar, conferir e planejar a restauração.
// Trabalham sobre as entradas do armazenamento ({ chave: texto }); quem lê e grava no aparelho é outro módulo.

export const APP_DO_BACKUP = 'contacerta';
export const FORMATO_DO_BACKUP = 1;

const PREFIXO_DO_ANO = 'contacerta:ano:';
/** Nome usado quando o app se chamava Orçamento Quinzenal: também conta como dado salvo. */
const PREFIXO_DO_ANO_ANTIGO = 'orcamento-quinzenal:ano:';
const CHAVE_DAS_TAREFAS = 'contacerta:tarefas';
const CHAVE_DAS_PREFERENCIAS = 'contacerta:preferencias';
/** Tetos, reserva, objetivos e dívidas (desde a 3.16.0; backups mais antigos não têm). */
const CHAVE_DO_PLANEJAMENTO = 'contacerta:planejamento';
/** Cadastro de categorias dos gastos (desde a 3.18.0; sem ele, valem as categorias iniciais). */
const CHAVE_DAS_CATEGORIAS = 'contacerta:categorias';
/** Fontes de recebimento criadas pela pessoa (desde a 3.23.0; sem elas, só existe o salário). */
const CHAVE_DAS_FONTES = 'contacerta:fontes';
/** Lojas já lidas em cupons: nome, ramo e a categoria usada da última vez (desde a 3.19.0). */
const CHAVE_DAS_LOJAS = 'contacerta:lojas';
const MESES_NO_ANO = 12;
const ANO_NA_CHAVE = /^\d{4}$/;

/** Código do aparelho, licença e início do teste grátis: vão só para o backup do Google, nunca para o arquivo exportado. */
export const CHAVES_DA_IDENTIDADE = Object.freeze({
  codigoDoAparelho: 'contacerta:codigoDoAparelho',
  licenca: 'contacerta:licenca',
  inicioDoTeste: 'contacerta:inicioDoTeste',
});

export const MOTIVO_DA_RECUSA = Object.freeze({
  CORROMPIDO: 'corrompido',
  OUTRO_APP: 'outro-app',
  FORMATO_DESCONHECIDO: 'formato-desconhecido',
});

/** O arquivo não serve para restaurar; `motivo` diz por quê, para a tela explicar. */
export class ErroBackupRecusado extends Error {
  constructor(motivo, detalhe) {
    super(`Backup recusado (${motivo})${detalhe ? `: ${detalhe}` : ''}`);
    this.name = 'ErroBackupRecusado';
    this.motivo = motivo;
  }
}

/** Mudou algo que entra no backup? (a cotação do dólar, por exemplo, não entra) */
export function entraNoBackup(chave) {
  return chave.startsWith(PREFIXO_DO_ANO) || chave === CHAVE_DAS_TAREFAS || chave === CHAVE_DAS_PREFERENCIAS
    || chave === CHAVE_DO_PLANEJAMENTO || chave === CHAVE_DAS_CATEGORIAS || chave === CHAVE_DAS_FONTES || chave === CHAVE_DAS_LOJAS
    || Object.values(CHAVES_DA_IDENTIDADE).includes(chave);
}

/** Sem nenhum ano nem tarefa salvos: aparelho novo ou app reinstalado. */
export function estaVazio(entradas) {
  const temAno = Object.keys(entradas).some((chave) => chave.startsWith(PREFIXO_DO_ANO) || chave.startsWith(PREFIXO_DO_ANO_ANTIGO));
  return !temAno && !temTarefas(entradas[CHAVE_DAS_TAREFAS]);
}

function temTarefas(salvas) {
  try {
    const tarefas = JSON.parse(salvas ?? '[]');
    return !Array.isArray(tarefas) || tarefas.length > 0;
  } catch {
    return true;
  }
}

/**
 * @param {Record<string, string>} entradas
 * @param {{ versaoDoApp: string, geradoEm: string }} origem `geradoEm` em ISO 8601
 */
export function montarBackup(entradas, { versaoDoApp, geradoEm }) {
  const dados = {
    anos: lerAnos(entradas),
    tarefas: lerJson(entradas[CHAVE_DAS_TAREFAS]) ?? [],
    preferencias: lerJson(entradas[CHAVE_DAS_PREFERENCIAS]) ?? {},
    ...comPlanejamento(lerJson(entradas[CHAVE_DO_PLANEJAMENTO])),
    ...comCategorias(lerJson(entradas[CHAVE_DAS_CATEGORIAS])),
    ...comFontes(lerJson(entradas[CHAVE_DAS_FONTES])),
    ...comLojas(lerJson(entradas[CHAVE_DAS_LOJAS])),
  };
  return { app: APP_DO_BACKUP, formato: FORMATO_DO_BACKUP, versaoDoApp, geradoEm, contagens: contar(dados), dados };
}

/** Ano ilegível no aparelho fica de fora: o app já o trata à parte e ele não estragaria o backup inteiro. */
function lerAnos(entradas) {
  const anos = {};
  for (const [chave, valor] of Object.entries(entradas)) {
    if (!chave.startsWith(PREFIXO_DO_ANO)) continue;
    const ano = chave.slice(PREFIXO_DO_ANO.length);
    const meses = lerJson(valor);
    if (ANO_NA_CHAVE.test(ano) && ehAno(meses)) anos[ano] = meses;
  }
  return anos;
}

/** O planejamento só entra no backup quando existe e é legível; sem ele, o backup fica como nas versões antigas. */
function comPlanejamento(planejamento) {
  return ehObjeto(planejamento) ? { planejamento } : {};
}

/** O cadastro de categorias só entra quando a pessoa já mexeu nele (e ele é legível). */
function comCategorias(categorias) {
  return Array.isArray(categorias) ? { categorias } : {};
}

/** As fontes só entram quando a pessoa já criou alguma (e o cadastro é legível). */
function comFontes(fontes) {
  return Array.isArray(fontes) ? { fontes } : {};
}

/** As lojas só entram quando a pessoa já leu algum cupom (e elas são legíveis). */
function comLojas(lojas) {
  return ehObjeto(lojas) ? { lojas } : {};
}

function contar({ anos, tarefas }) {
  const listasDeMeses = Object.values(anos);
  return {
    anos: listasDeMeses.length,
    lancamentos: listasDeMeses.flat().reduce((total, lancamentos) => total + lancamentos.length, 0),
    tarefas: tarefas.length,
  };
}

/** @param {Record<string, string>} entradas */
export function montarIdentidade(entradas, { versaoDoApp, geradoEm }) {
  return {
    app: APP_DO_BACKUP,
    formato: FORMATO_DO_BACKUP,
    tipo: 'identidade',
    versaoDoApp,
    geradoEm,
    codigoDoAparelho: entradas[CHAVES_DA_IDENTIDADE.codigoDoAparelho] ?? null,
    licenca: entradas[CHAVES_DA_IDENTIDADE.licenca] ?? null,
    inicioDoTeste: entradas[CHAVES_DA_IDENTIDADE.inicioDoTeste] ?? null,
  };
}

/** Confere o texto de um backup e devolve o objeto; recusa com ErroBackupRecusado o que não puder restaurar. */
export function lerBackup(texto) {
  const backup = conferirCabecalho(texto);
  const { dados } = backup;
  if (!dados || typeof dados !== 'object') throw new ErroBackupRecusado(MOTIVO_DA_RECUSA.CORROMPIDO, 'sem dados');
  if (!ehObjeto(dados.anos) || !Object.entries(dados.anos).every(([ano, meses]) => ANO_NA_CHAVE.test(ano) && ehAno(meses))) {
    throw new ErroBackupRecusado(MOTIVO_DA_RECUSA.CORROMPIDO, 'anos ilegíveis');
  }
  if (!Array.isArray(dados.tarefas)) throw new ErroBackupRecusado(MOTIVO_DA_RECUSA.CORROMPIDO, 'tarefas ilegíveis');
  if (!ehObjeto(dados.preferencias)) throw new ErroBackupRecusado(MOTIVO_DA_RECUSA.CORROMPIDO, 'preferências ilegíveis');
  if (dados.planejamento !== undefined && !ehObjeto(dados.planejamento)) {
    throw new ErroBackupRecusado(MOTIVO_DA_RECUSA.CORROMPIDO, 'planejamento ilegível');
  }
  if (dados.categorias !== undefined && !Array.isArray(dados.categorias)) {
    throw new ErroBackupRecusado(MOTIVO_DA_RECUSA.CORROMPIDO, 'categorias ilegíveis');
  }
  if (dados.fontes !== undefined && !Array.isArray(dados.fontes)) throw new ErroBackupRecusado(MOTIVO_DA_RECUSA.CORROMPIDO, 'fontes ilegíveis');
  if (dados.lojas !== undefined && !ehObjeto(dados.lojas)) throw new ErroBackupRecusado(MOTIVO_DA_RECUSA.CORROMPIDO, 'lojas ilegíveis');
  return backup;
}

export function lerIdentidade(texto) {
  const identidade = conferirCabecalho(texto);
  if (identidade.tipo !== 'identidade') throw new ErroBackupRecusado(MOTIVO_DA_RECUSA.CORROMPIDO, 'não é a identidade');
  return identidade;
}

function conferirCabecalho(texto) {
  let conteudo;
  try {
    conteudo = JSON.parse(texto);
  } catch (erro) {
    throw new ErroBackupRecusado(MOTIVO_DA_RECUSA.CORROMPIDO, erro.message);
  }
  if (!ehObjeto(conteudo)) throw new ErroBackupRecusado(MOTIVO_DA_RECUSA.CORROMPIDO, 'não é um objeto');
  if (conteudo.app !== APP_DO_BACKUP) throw new ErroBackupRecusado(MOTIVO_DA_RECUSA.OUTRO_APP, String(conteudo.app));
  if (conteudo.formato !== FORMATO_DO_BACKUP) throw new ErroBackupRecusado(MOTIVO_DA_RECUSA.FORMATO_DESCONHECIDO, String(conteudo.formato));
  if (Number.isNaN(Date.parse(conteudo.geradoEm))) throw new ErroBackupRecusado(MOTIVO_DA_RECUSA.CORROMPIDO, 'data ilegível');
  return conteudo;
}

/** Algo para trazer de volta? Um backup sem anos nem tarefas não vale a restauração automática. */
export function temDadosParaRestaurar(backup) {
  return Object.keys(backup.dados.anos).length > 0 || backup.dados.tarefas.length > 0;
}

/**
 * O que gravar e o que apagar para o aparelho ficar igual ao backup: os anos (e o cadastro de categorias) que não estão no backup saem,
 * para não misturar dois históricos. A identidade só entra quando vier (backup do Google, nunca arquivo exportado).
 * @param {Record<string, string>} entradasAtuais
 * @param {object} backup já conferido por lerBackup
 * @param {object} [identidade] já conferida por lerIdentidade
 * @returns {{ gravar: Record<string, string>, apagar: string[] }}
 */
export function planejarRestauracao(entradasAtuais, backup, identidade) {
  const gravar = {};
  for (const [ano, meses] of Object.entries(backup.dados.anos)) gravar[PREFIXO_DO_ANO + ano] = JSON.stringify(meses);
  gravar[CHAVE_DAS_TAREFAS] = JSON.stringify(backup.dados.tarefas);
  gravar[CHAVE_DAS_PREFERENCIAS] = JSON.stringify(backup.dados.preferencias);
  if (backup.dados.planejamento !== undefined) gravar[CHAVE_DO_PLANEJAMENTO] = JSON.stringify(backup.dados.planejamento);
  if (backup.dados.categorias !== undefined) gravar[CHAVE_DAS_CATEGORIAS] = JSON.stringify(backup.dados.categorias);
  if (backup.dados.fontes !== undefined) gravar[CHAVE_DAS_FONTES] = JSON.stringify(backup.dados.fontes);
  if (backup.dados.lojas !== undefined) gravar[CHAVE_DAS_LOJAS] = JSON.stringify(backup.dados.lojas);
  for (const [campo, chave] of Object.entries(CHAVES_DA_IDENTIDADE)) {
    if (identidade?.[campo]) gravar[chave] = identidade[campo];
  }
  // Backup sem cadastro de categorias (de antes da 3.18.0, ou de quem nunca mexeu nele): volta a carga inicial.
  // Sem fontes (de antes da 3.23.0): só o salário.
  // Sem lojas (de antes da 3.19.0): o app esquece as lojas, como num aparelho novo.
  const substituidas = [CHAVE_DAS_CATEGORIAS, CHAVE_DAS_FONTES, CHAVE_DAS_LOJAS];
  const apagar = Object.keys(entradasAtuais).filter((chave) => (chave.startsWith(PREFIXO_DO_ANO) || substituidas.includes(chave))
    && !(chave in gravar));
  return { gravar, apagar };
}

/**
 * Na abertura, só restaura sozinho quando o app está vazio. Com dados no aparelho, o backup guardado é o
 * do próprio aparelho: restaurar por cima só pelo menu, com confirmação.
 */
export function deveRestaurarNaAbertura(entradas, backup) {
  return estaVazio(entradas) && temDadosParaRestaurar(backup);
}

function ehAno(meses) {
  return Array.isArray(meses) && meses.length === MESES_NO_ANO && meses.every(Array.isArray);
}

function ehObjeto(valor) {
  return valor !== null && typeof valor === 'object' && !Array.isArray(valor);
}

function lerJson(texto) {
  if (texto === undefined || texto === null) return undefined;
  try {
    return JSON.parse(texto);
  } catch {
    return undefined;
  }
}
