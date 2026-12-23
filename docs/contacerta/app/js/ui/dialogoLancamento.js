import { ErroValorInvalido } from '../dominio/dinheiro.js';
import { FONTE_PADRAO, fonteDoLancamento } from '../dominio/fontes.js';
import { TIPO } from '../dominio/orcamento.js';
import { ehDeSerie } from '../dominio/serie.js';
import { escaparHtml } from './formatacao.js';
import { ICONE } from './icones.js';
import { nomeDaCategoria } from './nomesDasCategorias.js';
import { opcoesDeFonte } from './nomesDasFontes.js';

const MAXIMO_DE_PARCELAS = 48;
/** Opção da lista de fontes que abre o campo para digitar o nome de uma nova. */
const NOVA_FONTE = '+nova';

/**
 * Janela para incluir ou editar um recebimento ou gasto. Descrição, valor, dia e categoria ficam à vista; parcelas,
 * repetição e fonte, em "mais opções", que começa fechada para quem está incluindo.
 * Editando um lançamento que se repete ou é parcelado, pergunta se a mudança vale também para os próximos meses
 * (`nosProximosMeses`).
 * No gasto, pergunta também a categoria (opcional, escolhida na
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
    campoDoValor: dialogo.querySelector('[data-campo="campo-valor"]'),
    maisOpcoes: dialogo.querySelector('[data-campo="mais-opcoes"]'),
    rotuloDeMaisOpcoes: dialogo.querySelector('[data-campo="rotulo-mais-opcoes"]'),
    repeticao: dialogo.querySelector('[data-campo="repeticao"]'),
    alcance: dialogo.querySelector('[data-campo="alcance"]'),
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
  /** O lançamento que está sendo editado; sem ele, a janela inclui um novo. */
  let emEdicao;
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

  /** Um campo recusado dentro de "mais opções" fechada não teria onde mostrar o motivo. */
  campos.maisOpcoes.addEventListener('invalid', () => { campos.maisOpcoes.open = true; }, true);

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
        valorCentavos: campos.campoDoValor.hidden ? emEdicao.valorCentavos : local.converterParaCentavos(campos.valor.value),
        dia: Number(campos.dia.value),
        categoria: campos.categorias.hidden ? undefined : categoriaEscolhida,
        ...(querNovaFonte() ? { novaFonte: campos.novaFonte.value.trim() } : { fonte: campos.fonte.value }),
        parcelas: campos.parcelamento.hidden ? 1 : quantasParcelas(),
        repetir: campos.repetir.checked,
        ...(emEdicao ? { nosProximosMeses: campos.alcance.querySelector('[value="proximos"]').checked } : {}),
      });
    } catch (erro) {
      if (!(erro instanceof ErroValorInvalido)) throw erro;
      mostrarErro(local.t('dialogo.erroValor', { exemplo: local.valorDeExemplo() }), campos.valor);
    }
  });
  dialogo.addEventListener('cancel', () => resolverAberto(undefined));

  function mostrarErro(texto, campo) {
    campos.erro.textContent = texto;
    if (campos.maisOpcoes.contains(campo)) campos.maisOpcoes.open = true;
    campo.focus();
  }

  function fechar(resultado) {
    dialogo.close();
    resolverAberto(resultado);
  }

  /**
   * @param {{ tipo: string, intervalo: { primeiroDia: number, ultimoDia: number }, diaSugerido?: number, lancamento?: object }} pedido
   *   lancamento: o que vai ser editado; sem ele, a janela começa vazia para um novo
   */
  function abrir({ tipo, intervalo, diaSugerido, lancamento }) {
    emEdicao = lancamento;
    const ehGasto = tipo === TIPO.DESPESA;
    campos.titulo.textContent = local.t(chaveDoTitulo(ehGasto, lancamento));
    campos.erro.textContent = '';
    campos.lerCupom.hidden = !ehGasto || lancamento !== undefined;
    prepararOEssencial({ ehGasto, intervalo, dia: lancamento?.dia ?? diaSugerido, lancamento });
    prepararMaisOpcoes({ ehGasto, lancamento });
    campos.alcance.hidden = !lancamento || !ehDeSerie(lancamento);
    campos.alcance.querySelector('[value="este"]').checked = true;
    dialogo.showModal();
    campos.descricao.focus();
    return new Promise((resolver) => { resolverAberto = resolver; });
  }

  /** Com os valores ocultos, editar não mostra o valor: ele fica como está. */
  function prepararOEssencial({ ehGasto, intervalo, dia, lancamento }) {
    campos.rotuloDoValor.textContent = local.t('dialogo.valor', { simbolo: local.simboloDaMoeda() });
    campos.valor.placeholder = local.formatarParaEdicao(0);
    campos.descricao.value = lancamento?.descricao ?? '';
    campos.valor.value = lancamento ? local.formatarParaEdicao(lancamento.valorCentavos) : '';
    campos.campoDoValor.hidden = lancamento !== undefined && local.valoresEstaoOcultos();
    campos.dia.min = intervalo.primeiroDia;
    campos.dia.max = intervalo.ultimoDia;
    campos.dia.value = dia;
    campos.categorias.hidden = !ehGasto;
    mostrarCategoria(lancamento?.categoria);
  }

  /** Parcelas só existem na compra nova; repetir, só no que ainda não se repete nem veio de um plano. */
  function prepararMaisOpcoes({ ehGasto, lancamento }) {
    const fonte = lancamento ? fonteDoLancamento(lancamento) : FONTE_PADRAO;
    campos.maisOpcoes.open = lancamento !== undefined;
    campos.parcelamento.hidden = !ehGasto || lancamento !== undefined;
    campos.parcelas.max = MAXIMO_DE_PARCELAS;
    campos.parcelas.value = '1';
    campos.dicaDasParcelas.textContent = '';
    campos.repeticao.hidden = lancamento !== undefined && (ehDeSerie(lancamento) || lancamento.plano !== undefined);
    campos.rotuloDeMaisOpcoes.textContent = local.t(chaveDeMaisOpcoes());
    campos.repetir.checked = false;
    campos.repetir.disabled = false;
    campos.rotuloDaFonte.textContent = local.t(ehGasto ? 'fontes.pagarCom' : 'fontes.fonte');
    campos.fonte.innerHTML = `${opcoesDeFonte(local, fonte)}<option value="${NOVA_FONTE}">${local.t('fontes.novaNaLista')}</option>`;
    campos.fonte.value = fonte;
    campos.novaFonte.value = '';
    campos.blocoDaNovaFonte.hidden = true;
  }

  /** O título diz o que há lá dentro, que muda conforme o lançamento. */
  function chaveDeMaisOpcoes() {
    if (!campos.parcelamento.hidden) return 'dialogo.maisOpcoesDoGasto';
    return campos.repeticao.hidden ? 'fontes.fonte' : 'dialogo.maisOpcoes';
  }

  return { abrir };
}

function chaveDoTitulo(ehGasto, lancamento) {
  if (lancamento) return ehGasto ? 'dialogo.editarGasto' : 'dialogo.editarRecebimento';
  return ehGasto ? 'dialogo.novoGasto' : 'dialogo.novoRecebimento';
}
