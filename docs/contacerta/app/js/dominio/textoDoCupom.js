// O que dá para tirar do texto de um cupom: o total, o CNPJ e o nome da loja, a data e a chave de acesso.
// Serve ao texto lido da foto (OCR) e à página de consulta da NFC-e na SEFAZ, que seguem o leiaute do DANFE NFC-e
// ("Valor a pagar R$", "CNPJ:", "Emissão: dd/mm/aaaa").
import { procurarChaveDeAcesso } from './chaveDeAcesso.js';
import { ehCnpjValido, limparCnpj } from './cnpj.js';
import { diasNoMes } from './orcamento.js';
import { normalizarParaBusca } from './textoParaBusca.js';

/** Do mais confiável ao menos: "valor a pagar" já desconta; "valor total" pode vir antes do desconto. */
const ROTULOS_DO_TOTAL = Object.freeze([/valor a pagar/, /total a pagar/, /valor total/, /\btotal\b/]);
/** Linhas com "total" que não são o total da compra. */
const NAO_E_O_TOTAL = /tribut|iten|desconto|troco|acrescimo|qtd|quantidade/;
const VALOR_EM_DINHEIRO = /(\d{1,3}(?:[.\s]\d{3})+|\d+)\s?[,.]\s?(\d{2})(?!\d)/;
const CNPJ_NO_TEXTO = /[0-9A-Z]{2}\.?[0-9A-Z]{3}\.?[0-9A-Z]{3}\/?[0-9A-Z]{4}-?\d{2}/g;
const DATA_NO_TEXTO = /(\d{2})\/(\d{2})\/(\d{4})/g;
/** O nome da loja fica no topo do cupom; mais abaixo são itens e pagamentos. */
const LINHAS_DO_TOPO = 6;
const LETRAS_MINIMAS_NO_NOME = 3;
const NAO_E_O_NOME = /cnpj|cpf|documento|auxiliar|nota fiscal|cupom|consumidor|eletronic|sefaz|consulta|extrato|\bie\b|inscricao|endereco|\brua\b|\bav\b|avenida|^\d/;
const ENTIDADES_HTML = Object.freeze({ nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" });

/**
 * @returns {{ valorCentavos?: number, cnpj?: string, nome?: string, data?: { ano: number, mes: number, dia: number },
 *             chave?: object }} só o que foi encontrado
 */
export function lerTextoDoCupom(texto) {
  const linhas = String(texto ?? '').split(/\r?\n/).map((linha) => linha.trim()).filter(Boolean);
  const chave = procurarChaveDeAcesso(linhas.join('\n'));
  return {
    ...comValor('valorCentavos', totalDaCompra(linhas)),
    ...comValor('cnpj', cnpjDaLoja(linhas)),
    ...comValor('nome', nomeDaLoja(linhas)),
    ...comValor('data', dataDaCompra(linhas)),
    ...comValor('chave', chave),
  };
}

const comValor = (campo, valor) => (valor === undefined ? {} : { [campo]: valor });

function totalDaCompra(linhas) {
  const normalizadas = linhas.map(normalizarParaBusca);
  for (const rotulo of ROTULOS_DO_TOTAL) {
    for (let indice = 0; indice < normalizadas.length; indice += 1) {
      const linha = normalizadas[indice];
      const posicao = linha.search(rotulo);
      if (posicao === -1 || NAO_E_O_TOTAL.test(linha)) continue;
      const valor = centavosNoTexto(linha.slice(posicao)) ?? centavosNoTexto(normalizadas[indice + 1] ?? '');
      if (valor !== undefined) return valor;
    }
  }
  return undefined;
}

/** "1.287,45", "1287.45" ou "87, 45" → centavos; os dois últimos dígitos são sempre os centavos. */
export function centavosNoTexto(texto) {
  const achado = VALOR_EM_DINHEIRO.exec(texto);
  if (!achado) return undefined;
  return Number(achado[1].replace(/\D/g, '')) * 100 + Number(achado[2]);
}

/** O CNPJ da linha "CNPJ" vem primeiro; sem ela, o primeiro CNPJ válido do texto. */
function cnpjDaLoja(linhas) {
  const ordenadas = [...linhas.filter((linha) => /cnpj/i.test(linha)), ...linhas];
  for (const linha of ordenadas) {
    const valido = [...linha.toUpperCase().matchAll(CNPJ_NO_TEXTO)].map(([achado]) => achado).find(ehCnpjValido);
    if (valido) return limparCnpj(valido);
  }
  return undefined;
}

function nomeDaLoja(linhas) {
  return linhas.slice(0, LINHAS_DO_TOPO).find((linha) => {
    const letras = linha.match(/\p{L}/gu)?.length ?? 0;
    return letras >= LETRAS_MINIMAS_NO_NOME && letras * 2 > linha.length && !NAO_E_O_NOME.test(normalizarParaBusca(linha));
  });
}

/** A data da linha de emissão vem primeiro; sem ela, a primeira data válida do texto. */
function dataDaCompra(linhas) {
  const ordenadas = [...linhas.filter((linha) => /emiss/i.test(linha)), ...linhas];
  for (const linha of ordenadas) {
    for (const [, dia, mes, ano] of linha.matchAll(DATA_NO_TEXTO)) {
      const data = { ano: Number(ano), mes: Number(mes) - 1, dia: Number(dia) };
      if (data.mes >= 0 && data.mes <= 11 && data.dia >= 1 && data.dia <= diasNoMes(data.ano, data.mes)) return Object.freeze(data);
    }
  }
  return undefined;
}

/**
 * A página de consulta da NFC-e na SEFAZ, lida como texto. O nome do emitente vem do topo do DANFE
 * (`class="txtTopo"`), que é mais confiável que a primeira linha da página.
 */
export function lerPaginaDaConsulta(html) {
  const lido = lerTextoDoCupom(textoDoHtml(html));
  const topo = /class="[^"]*\btxtTopo\b[^"]*"[^>]*>([^<]+)</i.exec(html);
  const nome = topo ? decodificarEntidades(topo[1]).trim() : '';
  return nome ? { ...lido, nome } : lido;
}

/** Tira scripts, estilos e marcação; cada bloco (div, linha de tabela, parágrafo) vira uma linha. */
export function textoDoHtml(html) {
  const semCodigo = String(html ?? '').replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '');
  const comQuebras = semCodigo.replace(/<br\s*\/?>|<\/(?:div|p|tr|li|h\d|td|th|span|label)>/gi, '\n');
  return decodificarEntidades(comQuebras.replace(/<[^>]+>/g, ' '))
    .split('\n').map((linha) => linha.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
}

function decodificarEntidades(texto) {
  return texto
    .replace(/&#x([0-9a-f]+);/gi, (_, codigo) => String.fromCodePoint(parseInt(codigo, 16)))
    .replace(/&#(\d+);/g, (_, codigo) => String.fromCodePoint(Number(codigo)))
    .replace(/&([a-z]+);/gi, (entidade, nome) => ENTIDADES_HTML[nome.toLowerCase()] ?? decodificarAcento(nome) ?? entidade);
}

/** &aacute; → á, &ccedil; → ç, &Atilde; → Ã: as entidades de acento que as páginas da SEFAZ usam. */
function decodificarAcento(nome) {
  const acento = /^([a-z])(acute|grave|circ|tilde|uml|cedil)$/i.exec(nome);
  if (!acento) return undefined;
  const marcas = { acute: '́', grave: '̀', circ: '̂', tilde: '̃', uml: '̈', cedil: '̧' };
  return (acento[1] + marcas[acento[2].toLowerCase()]).normalize('NFC');
}
