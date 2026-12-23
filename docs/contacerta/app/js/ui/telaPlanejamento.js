import { ErroValorInvalido } from '../dominio/dinheiro.js';
import { gruposDeCategorias } from '../dominio/categorias.js';
import { MODO, QUINZENA, chaveDoMes, deslocarMes, ehMesPosterior, quinzenaDoDia } from '../dominio/orcamento.js';
import { MESES_DA_RESERVA, TIPO_DE_DIVIDA } from '../dominio/planejamento.js';
import { VALOR_OCULTO } from '../i18n/localizacao.js';
import { escaparHtml } from './formatacao.js';
import { ICONE } from './icones.js';
import { nomeDaCategoria } from './nomesDasCategorias.js';

/** Cada área do planejamento tem a sua tela no menu. */
export const AREA = Object.freeze({ RESERVA: 'reserva', TETOS: 'tetos', DIVIDAS: 'dividas', OBJETIVOS: 'objetivos' });

const MAIOR_DIA_DO_MES = 31;
const DIA_SUGERIDO = Object.freeze({ [QUINZENA.PRIMEIRA]: 10, [QUINZENA.SEGUNDA]: 25 });
/** Opção do campo "Em qual quinzena": o valor do mês se divide, metade em cada uma. */
const NAS_DUAS = 'ambas';

/**
 * Tela de uma área do planejamento: reservas, teto por categoria (no mês aberto), objetivos, ou dívidas com
 * o que as parcelas já comprometem dos próximos meses. Cada formulário confere o que foi digitado aqui
 * mesmo e, se algo estiver errado, mostra o motivo sem perder o que a pessoa digitou.
 * Dívidas e objetivos são editados na própria lista; os que ainda não entram nos meses ganham o botão "Lançar nos meses",
 * que abre a mesma edição para escolher o dia e o primeiro mês.
 * No modo quinzenal, a pessoa escolhe antes de salvar em qual quinzena o plano entra, ou se ele se divide entre as duas.
 * Com os valores ocultos, os campos de dinheiro mostram a máscara e os botões de salvar ficam travados.
 */
export function criarTelaPlanejamento(container, { area, local, ...acoes }) {
  const desenharArea = {
    [AREA.RESERVA]: secaoDaReserva,
    [AREA.TETOS]: secaoDosTetos,
    [AREA.DIVIDAS]: (dados) => secaoDasDividas(dados) + secaoDoCompromisso(dados),
    [AREA.OBJETIVOS]: secaoDosObjetivos,
  }[area];
  let dadosNaTela;
  /** Id da dívida ou do objetivo com o formulário de edição aberto. */
  let emEdicao;

  container.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const formulario = evento.target;
    const tratar = {
      reserva: () => acoes.aoSalvarReserva({
        saldoCentavos: centavosDoCampo(formulario.elements.saldo),
        mesesDeMeta: Number(formulario.elements.meses.value),
        ...lerAgendaDaReserva(formulario),
      }),
      tetos: () => acoes.aoSalvarTetos(Object.fromEntries([...formulario.querySelectorAll('[data-categoria]')]
        .map((campo) => [campo.dataset.categoria, centavosDoCampo(campo)]))),
      objetivo: () => acoes.aoIncluirObjetivo(lerObjetivo(formulario)),
      divida: () => acoes.aoIncluirDivida(lerDivida(formulario)),
      'editar-objetivo': () => salvarEdicao(acoes.aoAlterarObjetivo, lerObjetivo(formulario)),
      'editar-divida': () => salvarEdicao(acoes.aoAlterarDivida, lerDivida(formulario)),
    }[formulario.dataset.formulario];
    if (!tratar) return;
    try {
      tratar();
    } catch (erro) {
      if (!(erro instanceof ErroDeCampo)) throw erro;
      formulario.querySelector('[data-campo="erro"]').textContent = erro.message;
      erro.campo?.focus();
    }
  });
  container.addEventListener('change', (evento) => {
    const campo = evento.target;
    if (campo.name === 'quinzena') mostrarDiasDaQuinzena(campo.form);
    if (!campo.matches('[data-campo="guardado-do-objetivo"]')) return;
    try {
      acoes.aoAtualizarObjetivo(campo.closest('[data-id]').dataset.id, centavosDoCampo(campo));
    } catch (erro) {
      if (!(erro instanceof ErroDeCampo)) throw erro;
      campo.setAttribute('aria-invalid', 'true');
    }
  });
  container.addEventListener('click', (evento) => {
    const botao = evento.target.closest('button[data-acao]');
    if (!botao) return;
    const id = botao.closest('[data-id]')?.dataset.id;
    if (botao.dataset.acao === 'excluir-objetivo') acoes.aoExcluirObjetivo(id);
    if (botao.dataset.acao === 'excluir-divida') acoes.aoExcluirDivida(id);
    if (botao.dataset.acao === 'editar-plano') editar(id);
    if (botao.dataset.acao === 'cancelar-edicao') editar(undefined);
  });

  function editar(id) {
    emEdicao = id;
    renderizar(dadosNaTela);
    container.querySelector('[data-formulario^="editar-"] input')?.focus();
  }

  function salvarEdicao(aoAlterar, dados) {
    const id = emEdicao;
    emEdicao = undefined;
    aoAlterar(id, dados);
  }

  class ErroDeCampo extends Error {
    constructor(mensagem, campo) {
      super(mensagem);
      this.campo = campo;
    }
  }

  /** Campo vazio vale zero; texto que não é dinheiro mostra o exemplo do formato certo. */
  function centavosDoCampo(campo) {
    if (campo.value.trim() === '') return 0;
    try {
      return local.converterParaCentavos(campo.value);
    } catch (erro) {
      if (!(erro instanceof ErroValorInvalido)) throw erro;
      throw new ErroDeCampo(local.t('dialogo.erroValor', { exemplo: local.valorDeExemplo() }), campo);
    }
  }

  function textoObrigatorio(campo, chaveDoErro) {
    if (campo.value.trim() === '') throw new ErroDeCampo(local.t(chaveDoErro), campo);
    return campo.value.trim();
  }

  function lerMes(campo, chaveDoErro) {
    const [ano, mes] = campo.value.split('-').map(Number);
    if (!Number.isInteger(ano) || !Number.isInteger(mes)) throw new ErroDeCampo(local.t(chaveDoErro), campo);
    return { ano, mes: mes - 1 };
  }

  /** Sem o campo da quinzena (modo mensal), vale qualquer dia do mês. */
  function lerAgenda({ quinzena, dia, segundoDia, inicio }) {
    if (quinzena?.value !== NAS_DUAS) return { dia: lerDia(dia, quinzena?.value), inicio: lerMes(inicio, 'planos.erroInicio') };
    return {
      dia: lerDia(dia, QUINZENA.PRIMEIRA), segundoDia: lerDia(segundoDia, QUINZENA.SEGUNDA), inicio: lerMes(inicio, 'planos.erroInicio'),
    };
  }

  function lerDia(campo, quinzena) {
    const dia = Number(campo.value);
    if (!Number.isInteger(dia) || dia < 1 || dia > MAIOR_DIA_DO_MES) throw new ErroDeCampo(local.t('planos.erroDia'), campo);
    if (quinzena && quinzenaDoDia(dia) !== quinzena) throw new ErroDeCampo(local.t(`planos.erroDia.${quinzena}`), campo);
    return dia;
  }

  /** Ao trocar de quinzena, o dia que não cabe nela dá lugar ao dia de costume; o segundo dia só aparece em "nas duas". */
  function mostrarDiasDaQuinzena({ elements: { quinzena, dia, segundoDia } }) {
    const nasDuas = quinzena.value === NAS_DUAS;
    const quinzenaDoCampo = nasDuas ? QUINZENA.PRIMEIRA : quinzena.value;
    if (quinzenaDoDia(Number(dia.value)) !== quinzenaDoCampo) dia.value = DIA_SUGERIDO[quinzenaDoCampo];
    dia.closest('label').querySelector('span').textContent = local.t(nasDuas ? 'planos.dia.primeira' : 'planos.dia');
    segundoDia.closest('label').hidden = !nasDuas;
  }

  /** Sem valor por mês, a reserva fica só anotada, fora dos meses. */
  function lerAgendaDaReserva(formulario) {
    const porMesCentavos = centavosDoCampo(formulario.elements.porMes);
    return porMesCentavos === 0 ? {} : { agenda: { ...lerAgenda(formulario.elements), porMesCentavos } };
  }

  function lerObjetivo(formulario) {
    const { nome, valor, guardado, prazo } = formulario.elements;
    const nomeDigitado = textoObrigatorio(nome, 'objetivos.erroNome');
    const valorCentavos = centavosDoCampo(valor);
    if (valorCentavos === 0) throw new ErroDeCampo(local.t('objetivos.erroValor'), valor);
    const prazoEscolhido = lerMes(prazo, 'objetivos.erroPrazo');
    const agenda = lerAgenda(formulario.elements);
    if (ehMesPosterior(agenda.inicio, prazoEscolhido)) throw new ErroDeCampo(local.t('objetivos.erroInicio'), formulario.elements.inicio);
    return { nome: nomeDigitado, valorCentavos, guardadoCentavos: centavosDoCampo(guardado), prazo: prazoEscolhido, agenda };
  }

  function lerDivida(formulario) {
    const { nome, tipo, saldo, juros, parcela } = formulario.elements;
    const nomeDigitado = textoObrigatorio(nome, 'dividas.erroNome');
    const jurosAoMes = Number(juros.value.replace(',', '.') || '0');
    if (!Number.isFinite(jurosAoMes) || jurosAoMes < 0 || jurosAoMes > 100) throw new ErroDeCampo(local.t('dividas.erroJuros'), juros);
    return {
      nome: nomeDigitado, tipo: tipo.value, saldoCentavos: centavosDoCampo(saldo), jurosAoMes, parcelaCentavos: centavosDoCampo(parcela),
      agenda: lerAgenda(formulario.elements),
    };
  }

  /**
   * @param {{ modo: string, hoje: object }} dados e mais os da área:
   *   reserva: `reserva`; tetos: `mes`, `tetos` e `tetosDefinidos` (centavos por categoria);
   *   dívidas: `dividas` e `compromissoFuturo` ({ totalCentavos, proximoMesCentavos, percentualDaRenda });
   *   objetivos: `objetivos` (lista de { objetivo, plano }).
   */
  function renderizar(dados) {
    dadosNaTela = dados;
    container.innerHTML = `
      <h2 class="titulo-da-tela">${local.t(`${area}.titulo`)}</h2>
      ${desenharArea(dados)}`;
  }

  function campoDeDinheiro(nome, centavos, { rotulo, atributos = '' }) {
    const valor = local.valoresEstaoOcultos()
      ? `value="${VALOR_OCULTO}" readonly`
      : `value="${centavos ? local.formatarParaEdicao(centavos) : ''}" placeholder="${local.formatarParaEdicao(0)}"`;
    return `<input name="${nome}" ${valor} inputmode="decimal" autocomplete="off" aria-label="${escaparHtml(rotulo)}" ${atributos}>`;
  }

  /** O dia e o primeiro mês em que o plano entra; num plano novo, o dia de costume e o mês que vem. */
  function camposDaAgenda(agenda) {
    const { t } = local;
    const { dia, segundoDia, inicio } = agenda ?? { dia: DIA_SUGERIDO[QUINZENA.PRIMEIRA], inicio: deslocarMes(dadosNaTela.hoje, 1) };
    const nasDuas = segundoDia !== undefined;
    const escolheQuinzena = dadosNaTela.modo === MODO.QUINZENAL || nasDuas;
    return `
          ${escolheQuinzena ? campoDaQuinzena(nasDuas ? NAS_DUAS : quinzenaDoDia(dia)) : ''}
          ${campoDoDia('dia', dia, t(nasDuas ? 'planos.dia.primeira' : 'planos.dia'))}
          ${escolheQuinzena ? campoDoDia('segundoDia', segundoDia ?? DIA_SUGERIDO[QUINZENA.SEGUNDA], t('planos.dia.segunda'), { oculto: !nasDuas }) : ''}
          <label><span>${t('planos.inicio')}</span><input name="inicio" type="month" value="${chaveDoMes(inicio)}"></label>`;
  }

  function campoDaQuinzena(escolhida) {
    const { t } = local;
    const rotulos = {
      [QUINZENA.PRIMEIRA]: t('mes.quinzena.primeira'), [QUINZENA.SEGUNDA]: t('mes.quinzena.segunda'), [NAS_DUAS]: t('planos.quinzena.ambas'),
    };
    return `
          <label><span>${t('planos.quinzena')}</span>
            <select name="quinzena">${Object.entries(rotulos).map(([valor, rotulo]) =>
              `<option value="${valor}" ${valor === escolhida ? 'selected' : ''}>${rotulo}</option>`).join('')}</select>
          </label>`;
  }

  function campoDoDia(nome, dia, rotulo, { oculto = false } = {}) {
    return `<label ${oculto ? 'hidden' : ''}><span>${rotulo}</span><input name="${nome}" type="number" min="1" max="${MAIOR_DIA_DO_MES}" inputmode="numeric" value="${dia}"></label>`;
  }

  function botoesDaEdicao() {
    return `
          <p class="dialogo__erro" data-campo="erro" role="alert"></p>
          <div class="dialogo__acoes">
            <button type="button" class="botao-secundario" data-acao="cancelar-edicao">${local.t('dialogo.cancelar')}</button>
            ${botaoSalvar(local.t('planejamento.salvar'))}
          </div>`;
  }

  function botaoEditar({ agenda, nome }) {
    const rotulo = local.t(agenda ? 'planos.editar' : 'planos.lancar');
    return `<button type="button" class="item-plano__editar" data-acao="editar-plano" aria-label="${escaparHtml(`${rotulo}: ${nome}`)}">${rotulo}</button>`;
  }

  function fraseDaAgenda({ agenda, ehPagamentoUnico = false }) {
    if (!agenda) return local.t('planos.fora');
    const frase = ehPagamentoUnico ? 'planos.umaVez' : 'planos.todoMes';
    const { dia, segundoDia } = agenda;
    return local.t(segundoDia === undefined ? frase : `${frase}.nasDuas`, { dia, segundoDia, mes: local.mesEAno(agenda.inicio) });
  }

  function botaoSalvar(rotulo) {
    return `<button type="submit" class="botao-primario" ${local.valoresEstaoOcultos() ? 'disabled' : ''}>${rotulo}</button>`;
  }

  function barra(percentual, rotulo, variante = '') {
    return `
      <div class="barra-plano ${variante ? `barra-plano--${variante}` : ''}" role="progressbar" aria-label="${escaparHtml(rotulo)}"
           aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(100, percentual)}">
        <span style="width: ${Math.min(100, percentual)}%"></span>
      </div>`;
  }

  function secaoDaReserva({ reserva }) {
    const { t, formatarMoeda } = local;
    const situacao = reserva.temMeta
      ? `
        <p class="plano__destaque">${t('reserva.cobre', { n: local.formatarNumero(reserva.mesesCobertos), meta: reserva.mesesDeMeta })}</p>
        ${barra(reserva.percentual, t('reserva.titulo'), reserva.percentual >= 100 ? 'completa' : '')}
        <p class="plano__detalhe">${t('reserva.detalhe', {
          basico: formatarMoeda(reserva.custoBasicoMensalCentavos), meta: formatarMoeda(reserva.metaCentavos),
        })}</p>
        <p class="plano__detalhe">${reserva.faltaCentavos === 0 ? t('reserva.completa') : t('reserva.falta', { valor: formatarMoeda(reserva.faltaCentavos) })}</p>`
      : `<p class="plano__detalhe">${t('reserva.semBasico')}</p>`;
    return `
      <section class="cartao plano">
        <p class="plano__detalhe">${t('reserva.explicacao')}</p>
        ${situacao}
        ${reserva.agenda ? `<p class="plano__detalhe">${fraseDaAgenda(reserva)}</p>` : ''}
        <form data-formulario="reserva" class="plano__formulario" novalidate>
          <label><span>${t('reserva.saldo')}</span>${campoDeDinheiro('saldo', reserva.saldoCentavos, { rotulo: t('reserva.saldo') })}</label>
          <label><span>${t('reserva.meta')}</span>
            <select name="meses">${MESES_DA_RESERVA.map((meses) =>
              `<option value="${meses}" ${meses === reserva.mesesDeMeta ? 'selected' : ''}>${t('reserva.meses', { n: meses })}</option>`).join('')}</select>
          </label>
          <label><span>${t('reserva.porMes')}</span>${campoDeDinheiro('porMes', reserva.agenda?.porMesCentavos ?? 0, { rotulo: t('reserva.porMes') })}
            <small class="plano__detalhe">${t('reserva.porMesDica')}</small></label>
          ${camposDaAgenda(reserva.agenda)}
          <p class="dialogo__erro" data-campo="erro" role="alert"></p>
          ${botaoSalvar(t('planejamento.salvar'))}
        </form>
      </section>`;
  }

  function secaoDosTetos({ mes, tetos, tetosDefinidos }) {
    const { t, formatarMoeda } = local;
    const avaliacao = new Map(tetos.map((teto) => [teto.categoria, teto]));
    return `
      <section class="cartao plano">
        <p class="plano__detalhe">${t('tetos.explicacao', { mes: local.mesEAno(mes) })}</p>
        <form data-formulario="tetos" class="plano__formulario" novalidate>
          ${gruposDeCategorias().filter(({ categorias }) => categorias.length > 0).map(({ grupo, categorias }) => `
            <p class="grupo-categoria grupo-categoria--${grupo}"><strong>${t(`grupo.${grupo}`)}</strong></p>
            ${categorias.map((categoria) => {
              const situacao = avaliacao.get(categoria);
              const nome = nomeDaCategoria(local, categoria);
              return `
              <div class="teto">
                <label class="teto__campo"><span>${escaparHtml(nome)}</span>
                  ${campoDeDinheiro(`teto-${categoria}`, tetosDefinidos[categoria] ?? 0, { rotulo: t('tetos.de', { categoria: nome }), atributos: `data-categoria="${escaparHtml(categoria)}"` })}
                </label>
                ${situacao ? `
                ${barra(situacao.percentual, t('tetos.de', { categoria: nome }), situacao.situacao)}
                <span class="teto__uso teto__uso--${situacao.situacao}">${t(`tetos.uso.${situacao.situacao}`, {
                  n: situacao.percentual, gasto: formatarMoeda(situacao.gastoCentavos), teto: formatarMoeda(situacao.tetoCentavos),
                })}</span>` : ''}
              </div>`;
            }).join('')}`).join('')}
          <p class="dialogo__erro" data-campo="erro" role="alert"></p>
          ${botaoSalvar(t('tetos.salvar'))}
        </form>
      </section>`;
  }

  function secaoDoCompromisso({ compromissoFuturo: { totalCentavos, proximoMesCentavos, percentualDaRenda } }) {
    const { t, formatarMoeda } = local;
    return `
      <section class="cartao plano">
        <h3>${t('parcelas.titulo')}</h3>
        <p class="plano__detalhe">${totalCentavos === 0 ? t('parcelas.nenhuma') : t('parcelas.compromisso', {
          total: formatarMoeda(totalCentavos), proximo: formatarMoeda(proximoMesCentavos), n: percentualDaRenda,
        })}</p>
        <p class="plano__detalhe">${t('parcelas.comoLancar')}</p>
      </section>`;
  }

  function secaoDosObjetivos({ objetivos }) {
    const { t, formatarMoeda } = local;
    return `
      <section class="cartao plano">
        <p class="plano__detalhe">${t('objetivos.explicacao')}</p>
        <ul class="lista-plano">
          ${objetivos.length === 0 ? `<li class="lista-vazia">${t('objetivos.nenhum')}</li>` : ''}
          ${objetivos.map(({ objetivo, plano }) => `
          <li class="item-plano" data-id="${escaparHtml(objetivo.id)}">
            ${objetivo.id === emEdicao ? edicaoDoObjetivo(objetivo) : `
            <div class="item-plano__topo">
              <strong>${escaparHtml(objetivo.nome)}</strong>
              <button type="button" class="botao-icone botao-excluir" data-acao="excluir-objetivo"
                      aria-label="${escaparHtml(t('lancamento.excluirItem', { descricao: objetivo.nome }))}">${ICONE.excluir}</button>
            </div>
            ${barra(plano.percentual, objetivo.nome, plano.concluido ? 'completa' : '')}
            <span class="plano__detalhe">${t('objetivos.progresso', {
              guardado: formatarMoeda(objetivo.guardadoCentavos), valor: formatarMoeda(objetivo.valorCentavos), prazo: local.mesEAno(objetivo.prazo),
            })}</span>
            <span class="plano__destaque">${fraseDoPlano(plano)}</span>
            ${plano.concluido ? '' : `<span class="plano__detalhe">${fraseDaAgenda(objetivo)}</span>`}
            <label class="item-plano__campo"><span>${t('objetivos.jaGuardado')}</span>
              ${campoDeDinheiro('guardado', objetivo.guardadoCentavos, { rotulo: t('objetivos.jaGuardado'), atributos: 'data-campo="guardado-do-objetivo"' })}
            </label>
            ${botaoEditar(objetivo)}`}
          </li>`).join('')}
        </ul>
        <form data-formulario="objetivo" class="plano__formulario" novalidate>
          <h4>${t('objetivos.novo')}</h4>
          ${camposDoObjetivo()}
          <p class="dialogo__erro" data-campo="erro" role="alert"></p>
          ${botaoSalvar(t('objetivos.incluir'))}
        </form>
      </section>`;
  }

  function camposDoObjetivo({ nome = '', valorCentavos = 0, guardadoCentavos = 0, prazo, agenda } = {}) {
    const { t } = local;
    return `
          <label><span>${t('objetivos.nome')}</span><input name="nome" maxlength="40" autocomplete="off" value="${escaparHtml(nome)}" placeholder="${escaparHtml(t('objetivos.exemplo'))}"></label>
          <label><span>${t('objetivos.valor')}</span>${campoDeDinheiro('valor', valorCentavos, { rotulo: t('objetivos.valor') })}</label>
          <label><span>${t('objetivos.jaGuardado')}</span>${campoDeDinheiro('guardado', guardadoCentavos, { rotulo: t('objetivos.jaGuardado') })}</label>
          <label><span>${t('objetivos.prazo')}</span><input name="prazo" type="month" value="${prazo ? chaveDoMes(prazo) : ''}"></label>
          ${camposDaAgenda(agenda)}`;
  }

  function edicaoDoObjetivo(objetivo) {
    return `
        <form data-formulario="editar-objetivo" class="plano__formulario plano__formulario--primeiro" novalidate>
          ${camposDoObjetivo(objetivo)}
          ${botoesDaEdicao()}
        </form>`;
  }

  function fraseDoPlano(plano) {
    const { t, formatarMoeda } = local;
    if (plano.concluido) return t('objetivos.concluido');
    if (plano.prazoPassou) return t('objetivos.prazoPassou', { valor: formatarMoeda(plano.faltaCentavos) });
    return t('objetivos.porMes', { valor: formatarMoeda(plano.porMesCentavos), n: plano.mesesRestantes });
  }

  function secaoDasDividas({ dividas: resumo }) {
    const { t, formatarMoeda } = local;
    return `
      <section class="cartao plano">
        <p class="plano__detalhe">${t('dividas.explicacao')}</p>
        ${resumo.ordemParaPagar.length === 0 ? `<p class="lista-vazia">${t('dividas.nenhuma')}</p>` : `
        <div class="dividas__totais">
          <span>${t('dividas.total')}<strong>${formatarMoeda(resumo.totalCentavos)}</strong></span>
          <span>${t('dividas.jurosDoMes')}<strong>${formatarMoeda(resumo.jurosDoMesCentavos)}</strong></span>
        </div>
        <p class="plano__destaque">${t('dividas.pagarPrimeiro', {
          nome: `<strong>${escaparHtml(resumo.pagarPrimeiro.nome)}</strong>`, juros: local.formatarNumero(resumo.pagarPrimeiro.jurosAoMes),
        })}</p>
        ${resumo.emAlerta.length === 0 ? '' : `<p class="plano__alerta" role="status">${t('dividas.alerta', {
          nomes: local.listar(resumo.emAlerta.map((divida) => `<strong>${escaparHtml(divida.nome)}</strong>`)),
        })}</p>`}
        <ol class="lista-plano">
          ${resumo.ordemParaPagar.map((divida) => `
          <li class="item-plano ${divida.cara ? 'item-plano--alerta' : ''}" data-id="${escaparHtml(divida.id)}">
            ${divida.id === emEdicao ? edicaoDaDivida(divida) : `
            <div class="item-plano__topo">
              <strong>${escaparHtml(divida.nome)}</strong>
              <button type="button" class="botao-icone botao-excluir" data-acao="excluir-divida"
                      aria-label="${escaparHtml(t('lancamento.excluirItem', { descricao: divida.nome }))}">${ICONE.excluir}</button>
            </div>
            <span class="plano__detalhe">${t(`dividas.tipo.${divida.tipo}`)} · ${t('dividas.saldoEJuros', {
              saldo: formatarMoeda(divida.saldoCentavos), juros: local.formatarNumero(divida.jurosAoMes), valor: formatarMoeda(divida.jurosDoMesCentavos),
            })}</span>
            <span class="plano__detalhe">${prazoDaDivida(divida)}</span>
            ${divida.parcelaNaoCobreOsJuros ? '' : `<span class="plano__detalhe">${fraseDaAgenda({ ...divida, ehPagamentoUnico: divida.parcelaCentavos === 0 })}</span>`}
            ${botaoEditar(divida)}`}
          </li>`).join('')}
        </ol>`}
        <form data-formulario="divida" class="plano__formulario" novalidate>
          <h4>${t('dividas.nova')}</h4>
          ${camposDaDivida()}
          <p class="dialogo__erro" data-campo="erro" role="alert"></p>
          ${botaoSalvar(t('dividas.incluir'))}
        </form>
      </section>`;
  }

  function camposDaDivida({ nome = '', tipo: tipoAtual, saldoCentavos = 0, jurosAoMes, parcelaCentavos = 0, agenda } = {}) {
    const { t } = local;
    return `
          <label><span>${t('dividas.nome')}</span><input name="nome" maxlength="40" autocomplete="off" value="${escaparHtml(nome)}"></label>
          <label><span>${t('dividas.tipo')}</span>
            <select name="tipo">${Object.values(TIPO_DE_DIVIDA).map((tipo) =>
              `<option value="${tipo}" ${tipo === tipoAtual ? 'selected' : ''}>${t(`dividas.tipo.${tipo}`)}</option>`).join('')}</select>
          </label>
          <label><span>${t('dividas.saldo')}</span>${campoDeDinheiro('saldo', saldoCentavos, { rotulo: t('dividas.saldo') })}</label>
          <label><span>${t('dividas.juros')}</span><input name="juros" inputmode="decimal" autocomplete="off" placeholder="0" value="${jurosAoMes === undefined ? '' : local.numeroParaEdicao(jurosAoMes)}"></label>
          <label><span>${t('dividas.parcela')}</span>${campoDeDinheiro('parcela', parcelaCentavos, { rotulo: t('dividas.parcela') })}
            <small class="plano__detalhe">${t('dividas.parcelaDica')}</small></label>
          ${camposDaAgenda(agenda)}`;
  }

  function edicaoDaDivida(divida) {
    return `
        <form data-formulario="editar-divida" class="plano__formulario plano__formulario--primeiro" novalidate>
          ${camposDaDivida(divida)}
          ${botoesDaEdicao()}
        </form>`;
  }

  function prazoDaDivida(divida) {
    const { t } = local;
    if (divida.parcelaNaoCobreOsJuros) return t('dividas.parcelaNaoCobre');
    if (divida.mesesParaQuitar === undefined) return t('dividas.semParcela');
    return t('dividas.quitaEm', { n: divida.mesesParaQuitar });
  }

  return { renderizar };
}

