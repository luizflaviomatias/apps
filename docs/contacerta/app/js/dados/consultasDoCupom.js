// Consultas na internet feitas na leitura de um cupom: o cadastro da loja (nome e CNAE) pelo CNPJ, e a página
// da nota na SEFAZ (para o valor, quando o QR não traz). Só vai para fora o CNPJ da loja ou o endereço do próprio
// QR; nunca a foto nem dados da pessoa. A busca na rede é injetada (fetch ou o HTTP nativo no app).
import { ehEnderecoDaSefaz } from '../dominio/qrDoCupom.js';
import { lerPaginaDaConsulta } from '../dominio/textoDoCupom.js';
import { normalizarParaBusca } from '../dominio/textoParaBusca.js';

export const TEMPO_LIMITE_DAS_CONSULTAS_MS = 10_000;
/** Nome fantasia que é o nome do estabelecimento, não da loja ("DIRECAO GERAL" no Banco do Brasil): vale a razão social. */
const NOME_FANTASIA_GENERICO = /^(matriz|filial|sede|direcao geral|escritorio|deposito|loja\s*\d*|[\W\d]*)$/;
/** Algumas SEFAZ mostram a nota num quadro (iframe) dentro da página do QR. */
const QUADRO_DA_SEFAZ = /<iframe[^>]+src="([^"]+)"/i;

export class ErroConsultaDoCupom extends Error {
  constructor(mensagem, causa) {
    super(mensagem, { cause: causa });
    this.name = 'ErroConsultaDoCupom';
  }
}

/**
 * BrasilAPI (https://brasilapi.com.br/docs#tag/CNPJ): nome fantasia (ou razão social) e CNAE principal.
 * @param {{ endereco: string, buscarJson: (endereco: string) => Promise<object> }} dependencias
 * @returns {(cnpj: string) => Promise<{ nome: string, cnae?: string }>}
 */
export function criarConsultaDeCnpj({ endereco, buscarJson }) {
  return async (cnpj) => {
    const empresa = await buscarJson(`${endereco}${encodeURIComponent(cnpj)}`);
    const fantasia = String(empresa?.nome_fantasia ?? '').trim();
    const nome = NOME_FANTASIA_GENERICO.test(normalizarParaBusca(fantasia)) ? String(empresa?.razao_social ?? '').trim() : fantasia;
    if (!nome) throw new ErroConsultaDoCupom(`CNPJ ${cnpj} sem nome na consulta`);
    return { nome, ...(empresa.cnae_fiscal ? { cnae: String(empresa.cnae_fiscal) } : {}) };
  };
}

/**
 * Página da nota na SEFAZ do estado, aberta pelo endereço do QR (só endereços .gov.br).
 * @param {{ buscarTexto: (endereco: string) => Promise<string> }} dependencias
 * @returns {(endereco: string) => Promise<object>} o que `lerPaginaDaConsulta` achou
 */
export function criarConsultaDaSefaz({ buscarTexto }) {
  return async (enderecoDoQr) => {
    const endereco = sempreHttps(enderecoDoQr);
    conferirEndereco(endereco);
    const pagina = await buscarTexto(endereco);
    const lida = lerPaginaDaConsulta(pagina);
    const quadro = QUADRO_DA_SEFAZ.exec(pagina)?.[1];
    if (lida.valorCentavos !== undefined || !quadro) return lida;
    const enderecoDoQuadro = sempreHttps(new URL(quadro.replaceAll('&amp;', '&'), endereco).href);
    conferirEndereco(enderecoDoQuadro);
    return lerPaginaDaConsulta(await buscarTexto(enderecoDoQuadro));
  };
}

/** Muitos QR trazem http://; o Android recusa conexão sem criptografia e todas as SEFAZ atendem em https. */
const sempreHttps = (endereco) => endereco.replace(/^http:/i, 'https:');

function conferirEndereco(endereco) {
  if (!ehEnderecoDaSefaz(endereco)) throw new ErroConsultaDoCupom(`Endereço fora da SEFAZ: ${endereco}`);
}

/** No navegador (PWA): fetch com tempo limite. A SEFAZ costuma recusar (CORS); aí só a foto ajuda. */
export function criarBuscasNoNavegador(buscarNaRede = (...argumentos) => fetch(...argumentos)) {
  async function buscar(endereco) {
    const resposta = await buscarNaRede(endereco, { signal: AbortSignal.timeout(TEMPO_LIMITE_DAS_CONSULTAS_MS) });
    if (!resposta.ok) throw new ErroConsultaDoCupom(`HTTP ${resposta.status} em ${endereco}`);
    return resposta;
  }
  return {
    buscarJson: async (endereco) => (await buscar(endereco)).json(),
    buscarTexto: async (endereco) => (await buscar(endereco)).text(),
  };
}
