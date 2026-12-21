// O que o QR Code (ou o código de barras) de um cupom fiscal diz: a chave de acesso e, quando o formato traz,
// o valor e o dia da compra. Formatos aceitos:
// - NFC-e, parâmetro p= (versões 2 e 3): online "chave|versão|ambiente|…" (sem valor); em contingência
//   "chave|versão|ambiente|dia|valor|…" (com dia e valor).
// - NFC-e versão 1 (antiga): chNFe=…&vNF=…&dhEmi=<data em hexadecimal>.
// - CF-e SAT (SP) e MFE (CE): "chave|AAAAMMDDHHMMSS|valor|documento|assinatura".
// - Qualquer texto com uma chave de acesso válida (código de barras do DANFE, por exemplo): só a chave.
import { ErroChaveDeAcessoInvalida, lerChaveDeAcesso, procurarChaveDeAcesso } from './chaveDeAcesso.js';
import { diasNoMes } from './orcamento.js';

/** Contingência (emitida sem internet): o QR traz também o dia e o valor da nota. */
const PARTES_DO_QR_EM_CONTINGENCIA = 8;
const POSICAO_DO_DIA = 3;
const POSICAO_DO_VALOR = 4;
const VALOR_COM_PONTO = /^\d+(?:\.\d{1,2})?$/;
const DATA_DO_SAT = /^(\d{4})(\d{2})(\d{2})/;
const DATA_ISO = /^(\d{4})-(\d{2})-(\d{2})/;

export class ErroQrNaoEhCupom extends Error {
  constructor(texto) {
    super(`O código lido não é de um cupom fiscal: "${String(texto).slice(0, 80)}"`);
    this.name = 'ErroQrNaoEhCupom';
  }
}

/**
 * @returns {{ chave: object, valorCentavos?: number, data?: { ano: number, mes: number, dia: number },
 *             enderecoDeConsulta?: string }} `enderecoDeConsulta` só quando é de uma SEFAZ (domínio .gov.br).
 */
export function lerQrDoCupom(texto) {
  const lido = String(texto ?? '').trim();
  const leitura = interpretar(lido);
  if (!leitura) throw new ErroQrNaoEhCupom(lido);
  return leitura;
}

function interpretar(texto) {
  try {
    return (ehEndereco(texto) ? lerEndereco(texto) : undefined)
      ?? (texto.includes('|') ? lerCupomSat(texto) : undefined)
      ?? soAChave(texto);
  } catch (erro) {
    if (erro instanceof ErroChaveDeAcessoInvalida) return undefined;
    throw erro;
  }
}

const ehEndereco = (texto) => /^https?:\/\//i.test(texto);

function lerEndereco(texto) {
  const endereco = enderecoOuNada(texto);
  if (!endereco) return undefined;
  const parametros = new Map([...endereco.searchParams].map(([nome, valor]) => [nome.toLowerCase(), valor]));
  const leitura = parametros.has('p') ? lerParametroP(parametros.get('p'))
    : parametros.has('chnfe') ? lerVersao1(parametros)
      : soAChave(texto);
  if (!leitura) return undefined;
  return ehEnderecoDaSefaz(endereco) ? { ...leitura, enderecoDeConsulta: endereco.href } : leitura;
}

function enderecoOuNada(texto) {
  try {
    return new URL(texto);
  } catch {
    return undefined;
  }
}

/** Só endereços de governo: o app nunca consulta um endereço qualquer vindo de um QR. */
export function ehEnderecoDaSefaz(endereco) {
  const url = endereco instanceof URL ? endereco : new URL(endereco);
  return ['http:', 'https:'].includes(url.protocol) && url.hostname.endsWith('.gov.br');
}

function lerParametroP(parametro) {
  const partes = parametro.split('|');
  const chave = lerChaveDeAcesso(partes[0]);
  if (partes.length < PARTES_DO_QR_EM_CONTINGENCIA) return { chave };
  return {
    chave,
    ...valorEmCentavos(partes[POSICAO_DO_VALOR]),
    ...dataValida({ ano: chave.ano, mes: chave.mes, dia: Number(partes[POSICAO_DO_DIA]) }),
  };
}

function lerVersao1(parametros) {
  const chave = lerChaveDeAcesso(parametros.get('chnfe'));
  const emissao = DATA_ISO.exec(textoDeHexadecimal(parametros.get('dhemi') ?? ''));
  return {
    chave,
    ...valorEmCentavos(parametros.get('vnf')),
    ...(emissao ? dataValida({ ano: Number(emissao[1]), mes: Number(emissao[2]) - 1, dia: Number(emissao[3]) }) : {}),
  };
}

function textoDeHexadecimal(hexadecimal) {
  if (!/^(?:[0-9a-f]{2})+$/i.test(hexadecimal)) return '';
  return hexadecimal.match(/../g).map((par) => String.fromCharCode(parseInt(par, 16))).join('');
}

function lerCupomSat(texto) {
  const [inicio, momento = '', valor] = texto.split('|');
  const chave = procurarChaveDeAcesso(inicio);
  if (!chave) return undefined;
  const data = DATA_DO_SAT.exec(momento);
  return {
    chave,
    ...valorEmCentavos(valor),
    ...(data ? dataValida({ ano: Number(data[1]), mes: Number(data[2]) - 1, dia: Number(data[3]) }) : {}),
  };
}

function soAChave(texto) {
  const chave = procurarChaveDeAcesso(texto);
  return chave ? { chave } : undefined;
}

/** "87.45" (sempre com ponto nos códigos fiscais) → { valorCentavos: 8745 }; valor ilegível fica de fora. */
function valorEmCentavos(texto) {
  if (!VALOR_COM_PONTO.test(texto ?? '')) return {};
  const [reais, centavos = ''] = texto.split('.');
  return { valorCentavos: Number(reais) * 100 + Number(centavos.padEnd(2, '0')) };
}

function dataValida({ ano, mes, dia }) {
  const valida = Number.isInteger(dia) && mes >= 0 && mes <= 11 && dia >= 1 && dia <= diasNoMes(ano, mes);
  return valida ? { data: Object.freeze({ ano, mes, dia }) } : {};
}
