// Cotação do dólar comercial (venda): buscada ao vivo pelo aparelho ou publicada pelo site dos apps.

/**
 * `parcial`: cotação de um momento do dia, com o mercado aberto. `fechamento`: depois que o mercado fecha.
 * `abertura` continua aceita porque o site dos apps ainda pode publicar arquivos antigos com ela.
 */
export const MOMENTO_DA_COTACAO = Object.freeze({ ABERTURA: 'abertura', PARCIAL: 'parcial', FECHAMENTO: 'fechamento' });
export const FORMATO_DA_COTACAO = 1;
const FUSO_DO_MERCADO = 'America/Sao_Paulo';
/**
 * O câmbio à vista negocia até o fim da tarde: só a partir das 17h de Brasília a cotação vale como a do fechamento.
 * (Às 13h sai a PTAX do Banco Central, que é uma média do dia, não o fechamento.)
 */
const HORA_DO_FECHAMENTO = 17;

export class ErroCotacaoInvalida extends Error {
  constructor(detalhe) {
    super(`Cotação do dólar inválida: ${detalhe}`);
    this.name = 'ErroCotacaoInvalida';
  }
}

/**
 * Confere o arquivo publicado e devolve só o que a tela usa.
 * @returns {{ valor: number, variacaoPercentual: number, momento: string, cotadoEm: Date }}
 */
export function validarCotacao(dados) {
  if (dados?.formato !== FORMATO_DA_COTACAO) throw new ErroCotacaoInvalida(`formato ${dados?.formato}`);
  const { valor, variacaoPercentual, momento } = dados;
  const cotadoEm = new Date(dados.cotadoEm);
  if (!(Number.isFinite(valor) && valor > 0)) throw new ErroCotacaoInvalida(`valor ${valor}`);
  if (!Number.isFinite(variacaoPercentual)) throw new ErroCotacaoInvalida(`variação ${variacaoPercentual}`);
  if (!Object.values(MOMENTO_DA_COTACAO).includes(momento)) throw new ErroCotacaoInvalida(`momento "${momento}"`);
  if (Number.isNaN(cotadoEm.getTime())) throw new ErroCotacaoInvalida(`data "${dados.cotadoEm}"`);
  return { valor, variacaoPercentual, momento, cotadoEm };
}

/** A cotação é do dia informado, no fuso do aparelho? Senão, a tela avisa que ela é antiga. */
export function ehCotacaoDoDia({ cotadoEm }, { ano, mes, dia }) {
  return cotadoEm.getFullYear() === ano && cotadoEm.getMonth() === mes && cotadoEm.getDate() === dia;
}

/**
 * Antes das 17h de Brasília a cotação é parcial (o mercado ainda está aberto); depois, do fechamento,
 * em qualquer fuso do aparelho. Sábado e domingo não há pregão: a cotação é a do fechamento de sexta.
 */
export function momentoDaCotacao(cotadoEm) {
  const partes = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: FUSO_DO_MERCADO, hour: 'numeric', hourCycle: 'h23', weekday: 'short',
  }).formatToParts(cotadoEm).map(({ type, value }) => [type, value]));
  if (partes.weekday === 'Sat' || partes.weekday === 'Sun') return MOMENTO_DA_COTACAO.FECHAMENTO;
  return Number(partes.hour) < HORA_DO_FECHAMENTO ? MOMENTO_DA_COTACAO.PARCIAL : MOMENTO_DA_COTACAO.FECHAMENTO;
}
