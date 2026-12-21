import { ErroValorInvalido } from '../dominio/dinheiro.js';
import { gruposDeCategorias } from '../dominio/categorias.js';
import { MESES_DA_RESERVA, TIPO_DE_DIVIDA } from '../dominio/planejamento.js';
import { VALOR_OCULTO } from '../i18n/localizacao.js';
import { escaparHtml } from './formatacao.js';
import { ICONE } from './icones.js';
import { nomeDaCategoria } from './nomesDasCategorias.js';

/**
 * Tela "Planejamento": reserva de emergência, teto por categoria (no mês aberto), objetivos, dívidas e
 * o que as parcelas já comprometem dos próximos meses. Cada formulário confere o que foi digitado aqui
 * mesmo e, se algo estiver errado, mostra o motivo sem perder o que a pessoa digitou.
 * Com os valores ocultos, os campos de dinheiro mostram a máscara e os botões de salvar ficam travados.
 */
export function criarTelaPlanejamento(container, { local, ...acoes }) {
  container.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const formulario = evento.target;
    const tratar = {
      reserva: () => acoes.aoSalvarReserva({
        saldoCentavos: centavosDoCampo(formulario.elements.saldo),
        mesesDeMeta: Number(formulario.elements.meses.value),
      }),
      tetos: () => acoes.aoSalvarTetos(Object.fromEntries([...formulario.querySelectorAll('[data-categoria]')]
        .map((campo) => [campo.dataset.categoria, centavosDoCampo(campo)]))),
      objetivo: () => acoes.aoIncluirObjetivo(lerObjetivo(formulario)),
      divida: () => acoes.aoIncluirDivida(lerDivida(formulario)),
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
  });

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

  function lerObjetivo(formulario) {
    const { nome, valor, guardado, prazo } = formulario.elements;
    const nomeDigitado = textoObrigatorio(nome, 'objetivos.erroNome');
    const valorCentavos = centavosDoCampo(valor);
    if (valorCentavos === 0) throw new ErroDeCampo(local.t('objetivos.erroValor'), valor);
    const [ano, mes] = prazo.value.split('-').map(Number);
    if (!Number.isInteger(ano) || !Number.isInteger(mes)) throw new ErroDeCampo(local.t('objetivos.erroPrazo'), prazo);
    return { nome: nomeDigitado, valorCentavos, guardadoCentavos: centavosDoCampo(guardado), prazo: { ano, mes: mes - 1 } };
  }

  function lerDivida(formulario) {
    const { nome, tipo, saldo, juros, parcela } = formulario.elements;
    const nomeDigitado = textoObrigatorio(nome, 'dividas.erroNome');
    const jurosAoMes = Number(juros.value.replace(',', '.') || '0');
    if (!Number.isFinite(jurosAoMes) || jurosAoMes < 0 || jurosAoMes > 100) throw new ErroDeCampo(local.t('dividas.erroJuros'), juros);
    return {
      nome: nomeDigitado, tipo: tipo.value, saldoCentavos: centavosDoCampo(saldo), jurosAoMes, parcelaCentavos: centavosDoCampo(parcela),
    };
  }

  /**
   * @param {{ mes: { ano: number, mes: number }, hoje: object, reserva: object, tetos: object[],
   *           tetosDefinidos: Record<string, number>, objetivos: Array<{ objetivo: object, plano: object }>,
   *           dividas: object, compromissoFuturo: { totalCentavos: number, proximoMesCentavos: number, percentualDaRenda: number } }} dados
   */
  function renderizar(dados) {
    const { t } = local;
    container.innerHTML = `
      <h2 class="titulo-da-tela">${t('planejamento.titulo')}</h2>
      <p class="nota-rodape">${t('planejamento.explicacao')}</p>
      ${secaoDaReserva(dados.reserva)}
      ${secaoDosTetos(dados)}
      ${secaoDoCompromisso(dados.compromissoFuturo)}
      ${secaoDosObjetivos(dados.objetivos)}
      ${secaoDasDividas(dados.dividas)}`;
  }

  function campoDeDinheiro(nome, centavos, { rotulo, atributos = '' }) {
    const valor = local.valoresEstaoOcultos()
      ? `value="${VALOR_OCULTO}" readonly`
      : `value="${centavos ? local.formatarParaEdicao(centavos) : ''}" placeholder="${local.formatarParaEdicao(0)}"`;
    return `<input name="${nome}" ${valor} inputmode="decimal" autocomplete="off" aria-label="${escaparHtml(rotulo)}" ${atributos}>`;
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

  function secaoDaReserva(reserva) {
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
        <h3>${t('reserva.titulo')}</h3>
        <p class="plano__detalhe">${t('reserva.explicacao')}</p>
        ${situacao}
        <form data-formulario="reserva" class="plano__formulario" novalidate>
          <label><span>${t('reserva.saldo')}</span>${campoDeDinheiro('saldo', reserva.saldoCentavos, { rotulo: t('reserva.saldo') })}</label>
          <label><span>${t('reserva.meta')}</span>
            <select name="meses">${MESES_DA_RESERVA.map((meses) =>
              `<option value="${meses}" ${meses === reserva.mesesDeMeta ? 'selected' : ''}>${t('reserva.meses', { n: meses })}</option>`).join('')}</select>
          </label>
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
        <h3>${t('tetos.titulo')}</h3>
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

  function secaoDoCompromisso({ totalCentavos, proximoMesCentavos, percentualDaRenda }) {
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

  function secaoDosObjetivos(objetivos) {
    const { t, formatarMoeda } = local;
    return `
      <section class="cartao plano">
        <h3>${t('objetivos.titulo')}</h3>
        <p class="plano__detalhe">${t('objetivos.explicacao')}</p>
        <ul class="lista-plano">
          ${objetivos.length === 0 ? `<li class="lista-vazia">${t('objetivos.nenhum')}</li>` : ''}
          ${objetivos.map(({ objetivo, plano }) => `
          <li class="item-plano" data-id="${escaparHtml(objetivo.id)}">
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
            <label class="item-plano__campo"><span>${t('objetivos.jaGuardado')}</span>
              ${campoDeDinheiro('guardado', objetivo.guardadoCentavos, { rotulo: t('objetivos.jaGuardado'), atributos: 'data-campo="guardado-do-objetivo"' })}
            </label>
          </li>`).join('')}
        </ul>
        <form data-formulario="objetivo" class="plano__formulario" novalidate>
          <h4>${t('objetivos.novo')}</h4>
          <label><span>${t('objetivos.nome')}</span><input name="nome" maxlength="40" autocomplete="off" placeholder="${escaparHtml(t('objetivos.exemplo'))}"></label>
          <label><span>${t('objetivos.valor')}</span>${campoDeDinheiro('valor', 0, { rotulo: t('objetivos.valor') })}</label>
          <label><span>${t('objetivos.jaGuardado')}</span>${campoDeDinheiro('guardado', 0, { rotulo: t('objetivos.jaGuardado') })}</label>
          <label><span>${t('objetivos.prazo')}</span><input name="prazo" type="month"></label>
          <p class="dialogo__erro" data-campo="erro" role="alert"></p>
          ${botaoSalvar(t('objetivos.incluir'))}
        </form>
      </section>`;
  }

  function fraseDoPlano(plano) {
    const { t, formatarMoeda } = local;
    if (plano.concluido) return t('objetivos.concluido');
    if (plano.prazoPassou) return t('objetivos.prazoPassou', { valor: formatarMoeda(plano.faltaCentavos) });
    return t('objetivos.porMes', { valor: formatarMoeda(plano.porMesCentavos), n: plano.mesesRestantes });
  }

  function secaoDasDividas(resumo) {
    const { t, formatarMoeda } = local;
    return `
      <section class="cartao plano">
        <h3>${t('dividas.titulo')}</h3>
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
            <div class="item-plano__topo">
              <strong>${escaparHtml(divida.nome)}</strong>
              <button type="button" class="botao-icone botao-excluir" data-acao="excluir-divida"
                      aria-label="${escaparHtml(t('lancamento.excluirItem', { descricao: divida.nome }))}">${ICONE.excluir}</button>
            </div>
            <span class="plano__detalhe">${t(`dividas.tipo.${divida.tipo}`)} · ${t('dividas.saldoEJuros', {
              saldo: formatarMoeda(divida.saldoCentavos), juros: local.formatarNumero(divida.jurosAoMes), valor: formatarMoeda(divida.jurosDoMesCentavos),
            })}</span>
            <span class="plano__detalhe">${prazoDaDivida(divida)}</span>
          </li>`).join('')}
        </ol>`}
        <form data-formulario="divida" class="plano__formulario" novalidate>
          <h4>${t('dividas.nova')}</h4>
          <label><span>${t('dividas.nome')}</span><input name="nome" maxlength="40" autocomplete="off"></label>
          <label><span>${t('dividas.tipo')}</span>
            <select name="tipo">${Object.values(TIPO_DE_DIVIDA).map((tipo) => `<option value="${tipo}">${t(`dividas.tipo.${tipo}`)}</option>`).join('')}</select>
          </label>
          <label><span>${t('dividas.saldo')}</span>${campoDeDinheiro('saldo', 0, { rotulo: t('dividas.saldo') })}</label>
          <label><span>${t('dividas.juros')}</span><input name="juros" inputmode="decimal" autocomplete="off" placeholder="0"></label>
          <label><span>${t('dividas.parcela')}</span>${campoDeDinheiro('parcela', 0, { rotulo: t('dividas.parcela') })}</label>
          <p class="dialogo__erro" data-campo="erro" role="alert"></p>
          ${botaoSalvar(t('dividas.incluir'))}
        </form>
      </section>`;
  }

  function prazoDaDivida(divida) {
    const { t } = local;
    if (divida.parcelaNaoCobreOsJuros) return t('dividas.parcelaNaoCobre');
    if (divida.mesesParaQuitar === undefined) return t('dividas.semParcela');
    return t('dividas.quitaEm', { n: divida.mesesParaQuitar });
  }

  return { renderizar };
}

