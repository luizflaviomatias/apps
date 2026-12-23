import { ErroValorInvalido } from '../dominio/dinheiro.js';
import { FONTE_PADRAO } from '../dominio/fontes.js';
import { diasNoMes } from '../dominio/orcamento.js';
import { escaparHtml } from './formatacao.js';
import { ICONE } from './icones.js';
import { nomeDaCategoria } from './nomesDasCategorias.js';
import { opcoesDeFonte } from './nomesDasFontes.js';

/**
 * Conferência do gasto lido de um cupom, antes de salvar: loja (descrição), valor, dia, categoria, fonte e "já pago".
 * Nada é gravado aqui. A categoria pode ser uma do cadastro (`{ categoria }`) ou uma nova sugerida pelo ramo
 * da loja (`{ nova: { nome, grupo } }`, marcada como "nova"); tocar no campo abre a lista de categorias e troca.
 * `abrir(leitura)` devolve uma Promise com
 * `{ descricao, valorCentavos, dia, pago, fonte, escolha: { categoria? } | { nova } }`, ou `undefined` se a pessoa cancelar.
 */
export function criarDialogoConferirCupom(dialogo, { local, seletorDeCategoria }) {
  const formulario = dialogo.querySelector('form');
  const campos = {
    observacoes: dialogo.querySelector('[data-campo="observacoes"]'),
    descricao: formulario.elements.descricao,
    rotuloDoValor: dialogo.querySelector('[data-campo="rotulo-valor"]'),
    valor: formulario.elements.valor,
    dia: formulario.elements.dia,
    mes: dialogo.querySelector('[data-campo="mes"]'),
    escolherCategoria: dialogo.querySelector('[data-campo="escolher-categoria"]'),
    fonte: formulario.elements.fonte,
    pago: formulario.elements.pago,
    erro: dialogo.querySelector('[data-campo="erro"]'),
  };
  let escolha = {};
  let ultimoDia = 31;
  let resolverAberto = () => {};

  campos.escolherCategoria.addEventListener('click', async () => {
    const escolhida = await seletorDeCategoria.escolher(escolha.categoria);
    if (escolhida) mostrarCategoria({ categoria: escolhida.categoria });
    campos.escolherCategoria.focus();
  });

  function mostrarCategoria(nova) {
    escolha = nova;
    const nome = escolha.nova ? local.t('cupom.categoriaNova', { categoria: escolha.nova.nome }) : nomeDaCategoria(local, escolha.categoria);
    campos.escolherCategoria.innerHTML = `<span>${escaparHtml(nome)}</span>${ICONE.seguinte}`;
    campos.escolherCategoria.setAttribute('aria-label', local.t('categoria.escolher', { categoria: nome }));
  }

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    if (evento.submitter?.value === 'cancelar') return fechar(undefined);
    if (campos.descricao.value.trim() === '') return mostrarErro(local.t('dialogo.erroDescricao'), campos.descricao);
    const dia = Number(campos.dia.value);
    if (!Number.isInteger(dia) || dia < 1 || dia > ultimoDia) return mostrarErro(local.t('cupom.erroDia', { n: ultimoDia }), campos.dia);
    let valorCentavos;
    try {
      valorCentavos = local.converterParaCentavos(campos.valor.value);
    } catch (erro) {
      if (!(erro instanceof ErroValorInvalido)) throw erro;
    }
    if (!(valorCentavos > 0)) return mostrarErro(local.t('cupom.erroValor', { exemplo: local.valorDeExemplo() }), campos.valor);
    return fechar({ descricao: campos.descricao.value.trim(), valorCentavos, dia, pago: campos.pago.checked, fonte: campos.fonte.value, escolha });
  });
  dialogo.addEventListener('cancel', () => resolverAberto(undefined));

  function mostrarErro(texto, campo) {
    campos.erro.textContent = texto;
    campo.focus();
  }

  function fechar(resultado) {
    dialogo.close();
    resolverAberto(resultado);
  }

  /**
   * @param {{ descricao: string, valorCentavos?: number, ano: number, mes: number, dia: number,
   *           escolha: { categoria?: string } | { nova: object }, observacoes: string[], foraDoMesAberto: boolean }} leitura
   */
  function abrir({ descricao, valorCentavos, ano, mes, dia, escolha: escolhaInicial, observacoes, foraDoMesAberto }) {
    ultimoDia = diasNoMes(ano, mes);
    campos.observacoes.textContent = observacoes.join(' ');
    campos.descricao.value = descricao;
    campos.rotuloDoValor.textContent = local.t('dialogo.valor', { simbolo: local.simboloDaMoeda() });
    campos.valor.placeholder = local.formatarParaEdicao(0);
    campos.valor.value = valorCentavos === undefined ? '' : local.formatarParaEdicao(valorCentavos);
    campos.dia.min = 1;
    campos.dia.max = ultimoDia;
    campos.dia.value = dia;
    campos.mes.textContent = foraDoMesAberto ? local.t('cupom.vaiPara', { mes: local.mesEAno({ ano, mes }) }) : '';
    campos.fonte.innerHTML = opcoesDeFonte(local, FONTE_PADRAO);
    campos.fonte.value = FONTE_PADRAO;
    campos.pago.checked = true;
    campos.erro.textContent = '';
    mostrarCategoria(escolhaInicial);
    dialogo.showModal();
    (valorCentavos === undefined ? campos.valor : campos.descricao).focus();
    return new Promise((resolver) => { resolverAberto = resolver; });
  }

  return { abrir };
}
