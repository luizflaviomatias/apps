// Junta o que veio de cada fonte (QR, texto da foto, consulta da SEFAZ, cadastro da loja) num gasto só:
// nome da loja limpo para a descrição, mês e dia do gasto e a conferência de cupom já lançado.
import { formatarCnpj } from './cnpj.js';
import { TIPO } from './orcamento.js';

const TAMANHO_MAXIMO_DA_DESCRICAO = 60;
/** Sufixos jurídicos que não ajudam a reconhecer a loja: "Padaria Pão Bom Ltda" → "Padaria Pão Bom". */
const SUFIXOS_JURIDICOS = /[\s,.-]+(ltda\.?|me|epp|eireli|s\/a|s\.a\.?|sa|mei)\s*$/i;
const PALAVRAS_MINUSCULAS = new Set(['de', 'da', 'do', 'das', 'dos', 'e']);
const SIGLA = /^[^aeiouáéíóúâêôãõ]{2,3}$/i;

/**
 * Para cada campo, vale a primeira fonte que o trouxe (a ordem dos argumentos é a ordem de confiança);
 * o CNPJ da chave de acesso vale mais que o lido no texto.
 * @returns {{ chave?: object, cnpj?: string, valorCentavos?: number, data?: object, nome?: string, enderecoDeConsulta?: string }}
 */
export function juntarLeituras(...leituras) {
  const junta = {};
  for (const leitura of leituras.filter(Boolean)) {
    for (const [campo, valor] of Object.entries(leitura)) {
      if (junta[campo] === undefined && valor !== undefined && valor !== '') junta[campo] = valor;
    }
  }
  if (junta.chave) junta.cnpj = junta.chave.cnpj;
  return junta;
}

/** "SUPERMERCADOS BH COMERCIO DE ALIMENTOS LTDA" → "Supermercados BH Comercio de Alimentos" (até 60 letras). */
export function nomeDaLojaParaDescricao(nome) {
  const semSufixo = String(nome ?? '').replace(/\s+/g, ' ').trim().replace(SUFIXOS_JURIDICOS, '');
  const ehTudoMaiusculo = semSufixo === semSufixo.toUpperCase();
  const arrumado = ehTudoMaiusculo ? semSufixo.split(' ').map(arrumarPalavra).join(' ') : semSufixo;
  return arrumado.slice(0, TAMANHO_MAXIMO_DA_DESCRICAO).trim();
}

function arrumarPalavra(palavra, posicao) {
  const minuscula = palavra.toLowerCase();
  if (posicao > 0 && PALAVRAS_MINUSCULAS.has(minuscula)) return minuscula;
  if (SIGLA.test(palavra) && /\p{L}/u.test(palavra)) return palavra;
  return minuscula.charAt(0).toUpperCase() + minuscula.slice(1);
}

/** Sem nome da loja, a descrição é o CNPJ formatado; sem nada, texto vazio (a pessoa digita). */
export function descricaoDoGasto({ nome, cnpj }) {
  if (nome) return nomeDaLojaParaDescricao(nome);
  return cnpj ? `CNPJ ${formatarCnpj(cnpj)}` : '';
}

/**
 * Mês e dia do gasto: a data lida vale; sem ela, o mês da chave de acesso; sem chave, o mês aberto na tela.
 * Sem o dia, vale hoje (se for o mês de hoje) ou o dia 1, e `diaEstimado` avisa a tela para pedir conferência.
 */
export function destinoDoGasto({ data, chave }, { hoje, mesAberto }) {
  if (data) return { ano: data.ano, mes: data.mes, dia: data.dia, diaEstimado: false };
  const { ano, mes } = chave ?? mesAberto;
  const ehMesDeHoje = ano === hoje.ano && mes === hoje.mes;
  return { ano, mes, dia: ehMesDeHoje ? hoje.dia : 1, diaEstimado: true };
}

/** O gasto lançado antes a partir do mesmo cupom (mesma chave de acesso), se houver. */
export function gastoDoMesmoCupom(lancamentos, chaveDoCupom) {
  if (!chaveDoCupom) return undefined;
  return lancamentos.find((lancamento) => lancamento.tipo === TIPO.DESPESA && lancamento.chaveDoCupom === chaveDoCupom);
}
