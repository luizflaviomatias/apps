// Chave de acesso de um documento fiscal eletrônico (NF-e, NFC-e, CF-e SAT): 44 posições, com o dígito
// verificador no fim. Leiaute: UF (2) · ano e mês da emissão AAMM (4) · CNPJ do emitente (14) · modelo (2) ·
// série (3) · número (9) · forma de emissão (1) · código numérico (8) · dígito verificador (1).

const TAMANHO_DA_CHAVE = 44;
/** O CNPJ dentro da chave pode ser alfanumérico; o resto é só número. */
const FORMATO_DA_CHAVE = /^\d{6}[0-9A-Z]{14}\d{24}$/;
const SEQUENCIA_QUE_PODE_TER_CHAVE = /[0-9A-Z]{44,}/g;
const PRIMEIRO_PESO = 2;
const ULTIMO_PESO = 9;
const CODIGO_DO_ZERO = 48;

export const MODELO = Object.freeze({ NFE: '55', CFE_SAT: '59', NFCE: '65' });

export class ErroChaveDeAcessoInvalida extends Error {
  constructor(detalhe) {
    super(`Chave de acesso inválida: ${detalhe}`);
    this.name = 'ErroChaveDeAcessoInvalida';
  }
}

/**
 * Lê e confere uma chave (espaços e pontos são ignorados).
 * @returns {{ chave: string, uf: string, ano: number, mes: number, cnpj: string, modelo: string, serie: number, numero: number }}
 *   `mes` vai de 0 (janeiro) a 11, como no resto do app.
 */
export function lerChaveDeAcesso(texto) {
  const chave = String(texto ?? '').toUpperCase().replace(/[\s.]/g, '');
  if (chave.length !== TAMANHO_DA_CHAVE || !FORMATO_DA_CHAVE.test(chave)) throw new ErroChaveDeAcessoInvalida(`formato "${chave}"`);
  if (digitoVerificador(chave.slice(0, -1)) !== Number(chave.at(-1))) throw new ErroChaveDeAcessoInvalida(`dígito verificador de "${chave}"`);
  const mes = Number(chave.slice(4, 6)) - 1;
  if (mes < 0 || mes > 11) throw new ErroChaveDeAcessoInvalida(`mês ${chave.slice(4, 6)}`);
  return Object.freeze({
    chave,
    uf: chave.slice(0, 2),
    ano: 2000 + Number(chave.slice(2, 4)),
    mes,
    cnpj: chave.slice(6, 20),
    modelo: chave.slice(20, 22),
    serie: Number(chave.slice(22, 25)),
    numero: Number(chave.slice(25, 34)),
  });
}

/** Módulo 11 com pesos de 2 a 9, da direita para a esquerda; resto 0 ou 1 dá dígito 0. */
function digitoVerificador(base) {
  let soma = 0;
  let peso = PRIMEIRO_PESO;
  for (let posicao = base.length - 1; posicao >= 0; posicao -= 1) {
    soma += (base.charCodeAt(posicao) - CODIGO_DO_ZERO) * peso;
    peso = peso === ULTIMO_PESO ? PRIMEIRO_PESO : peso + 1;
  }
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

/**
 * A primeira chave válida no meio de um texto qualquer (texto lido da foto, código de barras do DANFE),
 * mesmo quebrada em blocos de 4 com espaço ou grudada em outros números. Sem chave válida: `undefined`.
 */
export function procurarChaveDeAcesso(texto) {
  const semSeparadores = String(texto ?? '').toUpperCase().replace(/(?<=\d)[ .](?=\d)/g, '');
  for (const [sequencia] of semSeparadores.matchAll(SEQUENCIA_QUE_PODE_TER_CHAVE)) {
    for (let inicio = 0; inicio + TAMANHO_DA_CHAVE <= sequencia.length; inicio += 1) {
      const lida = tentarLer(sequencia.slice(inicio, inicio + TAMANHO_DA_CHAVE));
      if (lida) return lida;
    }
  }
  return undefined;
}

function tentarLer(candidata) {
  if (!FORMATO_DA_CHAVE.test(candidata)) return undefined;
  try {
    return lerChaveDeAcesso(candidata);
  } catch (erro) {
    if (!(erro instanceof ErroChaveDeAcessoInvalida)) throw erro;
    return undefined;
  }
}
