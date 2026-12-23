import { ErroValorInvalido } from '../dominio/dinheiro.js';
import { FONTE_PADRAO } from '../dominio/fontes.js';
import { TIPO } from '../dominio/orcamento.js';
import { escaparHtml } from './formatacao.js';
import { ICONE } from './icones.js';
import { nomeDaCategoria } from './nomesDasCategorias.js';
import { opcoesDeFonte } from './nomesDasFontes.js';

const MAXIMO_DE_PARCELAS = 48;
/** Opção da lista de fontes que abre o campo para digitar o nome de uma nova. */
const NOVA_FONTE = '+nova';

/**
 * Janela para incluir um recebimento ou gasto; no gasto, pergunta também a categoria (opcional, escolhida na
 * lista do `seletorDeCategoria`, que abre por cima ao tocar no campo)
 * e em quantas parcelas foi a compra (com 2 ou mais, o valor digitado é o de cada parcela).
 * A fonte (de onde o recebimento vem ou com qual o gasto é pago) começa no salário; em "Nova fonte", o nome digitado
 * volta em `novaFonte`, e quem abriu a janela a cadastra.
 * "Repete todo mês" leva o lançamento para os meses seguintes (conta fixa).
 * No gasto, "Ler cupom fiscal" fecha a janela e devolve `{ lerCupom: true }`: quem abriu passa para a leitura do cupom.
 * Descrição e valor são conferidos aqui mesmo:
 * se algo estiver errado, a janela continua aberta com o que a pessoa digitou e mostra o motivo.
 * `abrir` devolve uma Promise com os dados digitados, ou `undefined` se a pessoa cancelar.
 */
export function criarDialogoLancamento(dialogo, { local, seletorDeCategoria }) {
  const formulario = dialogo.querySelector('form');
  const campos = {
    titulo: dialogo.querySelector('[data-campo="titulo"]'),
    rotuloDoValor: dialogo.querySelector('[data-campo="rotulo-valor"]'),
    descricao: formulario.elements.descricao,
    valor: formulario.elements.valor,
    dia: formulario.elements.dia,
    parcelas: formulario.elements.parcelas,
    repetir: formulario.elements.repetir,
    parcelamento: dialogo.querySelector('[data-campo="parcelamento"]'),
    dicaDasParcelas: dialogo.querySelector('[data-campo="dica-parcelas"]'),
    lerCupom: dialogo.querySelector('[data-campo="ler-cupom"]'),
    categorias: dialogo.querySelector('[data-campo="categorias"]'),
    escolherCategoria: dialogo.querySelector('[data-campo="escolher-categoria"]'),
    rotuloDaFonte: dialogo.querySelector('[data-campo="rotulo-fonte"]'),
    fonte: formulario.elements.fonte,
    blocoDaNovaFonte: dialogo.querySelector('[data-campo="nova-fonte"]'),
    novaFonte: formulario.elements.novaFonte,
    erro: dialogo.querySelector('[data-campo="erro"]'),
  };
  let categoriaEscolhida;
  let resolverAberto = () => {};

  campos.escolherCategoria.addEventListener('click', async () => {
    const escolha = await seletorDeCategoria.escolher(categoriaEscolhida);
    if (escolha) mostrarCategoria(escolha.categoria);
    campos.escolherCategoria.focus();
  });

  function mostrarCategoria(categoria) {
    categoriaEscolhida = categoria;
    const nome = categoria ? nomeDaCategoria(local, categoria) : local.t('categoria.nenhuma');
    campos.escolherCategoria.innerHTML = `<span>${escaparHtml(nome)}</span>${ICONE.seguinte}`;
    campos.escolherCategoria.setAttribute('aria-label', local.t('categoria.escolher', { categoria: nome }));
  }

  /** Com parcelas, "repete todo mês" não faz sentido: cada parcela já vai para o seu mês. */
  formulario.addEventListener('input', (evento) => {
    if (evento.target !== campos.parcelas) return;
    const parcelado = quantasParcelas() > 1;
    campos.repetir.disabled = parcelado;
    if (parcelado) campos.repetir.checked = false;
    campos.dicaDasParcelas.textContent = parcelado ? local.t('parcelas.dica', { n: quantasParcelas() }) : '';
  });

  campos.fonte.addEventListener('change', () => {
    campos.blocoDaNovaFonte.hidden = !querNovaFonte();
    if (querNovaFonte()) campos.novaFonte.focus();
  });

  function querNovaFonte() {
    return campos.fonte.value === NOVA_FONTE;
  }

  function quantasParcelas() {
    const numero = Number(campos.parcelas.value);
    return Number.isInteger(numero) && numero >= 1 ? Math.min(numero, MAXIMO_DE_PARCELAS) : 1;
  }

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    if (evento.submitter?.value === 'cancelar') return fechar(undefined);
    if (evento.submitter?.value === 'ler-cupom') return fechar({ lerCupom: true });
    if (campos.descricao.value.trim() === '') return mostrarErro(local.t('dialogo.erroDescricao'), campos.descricao);
    if (querNovaFonte() && campos.novaFonte.value.trim() === '') return mostrarErro(local.t('fontes.erroNome'), campos.novaFonte);
    try {
      fechar({
        descricao: campos.descricao.value,
        valorCentavos: local.converterParaCentavos(campos.valor.value),
        dia: Number(campos.dia.value),
        categoria: campos.categorias.hidden ? undefined : categoriaEscolhida,
        ...(querNovaFonte() ? { novaFonte: campos.novaFonte.value.trim() } : { fonte: campos.fonte.value }),
        parcelas: campos.parcelamento.hidden ? 1 : quantasParcelas(),
        repetir: campos.repetir.checked,
      });
    } catch (erro) {
      if (!(erro instanceof ErroValorInvalido)) throw erro;
      mostrarErro(local.t('dialogo.erroValor', { exemplo: local.valorDeExemplo() }), campos.valor);
    }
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

  function abrir({ tipo, intervalo, diaSugerido }) {
    campos.titulo.textContent = local.t(tipo === TIPO.RECEITA ? 'dialogo.novoRecebimento' : 'dialogo.novoGasto');
    campos.rotuloDoValor.textContent = local.t('dialogo.valor', { simbolo: local.simboloDaMoeda() });
    campos.valor.placeholder = local.formatarParaEdicao(0);
    campos.descricao.value = '';
    campos.valor.value = '';
    campos.erro.textContent = '';
    campos.dia.min = intervalo.primeiroDia;
    campos.dia.max = intervalo.ultimoDia;
    campos.dia.value = diaSugerido;
    campos.categorias.hidden = tipo !== TIPO.DESPESA;
    campos.lerCupom.hidden = tipo !== TIPO.DESPESA;
    campos.parcelamento.hidden = tipo !== TIPO.DESPESA;
    campos.parcelas.max = MAXIMO_DE_PARCELAS;
    campos.parcelas.value = '1';
    campos.repetir.checked = false;
    campos.repetir.disabled = false;
    campos.dicaDasParcelas.textContent = '';
    campos.rotuloDaFonte.textContent = local.t(tipo === TIPO.RECEITA ? 'fontes.fonte' : 'fontes.pagarCom');
    campos.fonte.innerHTML = `${opcoesDeFonte(local, FONTE_PADRAO)}<option value="${NOVA_FONTE}">${local.t('fontes.novaNaLista')}</option>`;
    campos.fonte.value = FONTE_PADRAO;
    campos.novaFonte.value = '';
    campos.blocoDaNovaFonte.hidden = true;
    mostrarCategoria(undefined);
    dialogo.showModal();
    campos.descricao.focus();
    return new Promise((resolver) => { resolverAberto = resolver; });
  }

  return { abrir };
}
