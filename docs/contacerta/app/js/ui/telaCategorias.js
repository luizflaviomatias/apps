import { GRUPO, TAMANHO_MAXIMO_DO_NOME, TAMANHO_MAXIMO_DOS_EXEMPLOS } from '../dominio/categorias.js';
import { escaparHtml } from './formatacao.js';
import { ICONE } from './icones.js';

/**
 * Tela "Categorias" (menu → Categorias): o cadastro das categorias dos gastos, por grupo. Incluir uma nova,
 * editar nome, grupo e exemplos, subir e descer dentro do grupo e excluir. Guardar dinheiro não pode ser excluída
 * nem mudar de grupo. Nas de fábrica, salvar com o nome (ou os exemplos) de fábrica, ou vazio, volta ao texto do
 * idioma. Cada formulário confere o que foi digitado aqui mesmo (nome vazio ou repetido) e mostra o motivo sem
 * perder o que a pessoa digitou.
 * @param {{ local: object, aoIncluir: Function, aoAlterar: Function, aoMover: Function, aoExcluir: Function }} dependencias
 */
export function criarTelaCategorias(container, { local, ...acoes }) {
  /** A categoria aberta para edição (uma por vez) e o que foi desenhado por último, para redesenhar ao abrir ou fechar. */
  let editando;
  let ultimosDados;

  container.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const formulario = evento.target;
    try {
      if (formulario.dataset.formulario === 'nova') acoes.aoIncluir(lerNova(formulario));
      if (formulario.dataset.formulario === 'editar') {
        const { id } = formulario.closest('[data-id]').dataset;
        const alteracoes = lerEdicao(formulario, categoriaPeloId(id));
        editando = undefined;
        acoes.aoAlterar(id, alteracoes);
      }
    } catch (erro) {
      if (!(erro instanceof ErroDeCampo)) throw erro;
      formulario.querySelector('[data-campo="erro"]').textContent = erro.message;
      erro.campo?.focus();
    }
  });
  container.addEventListener('click', (evento) => {
    const botao = evento.target.closest('button[data-acao]');
    if (!botao) return;
    const id = botao.closest('[data-id]')?.dataset.id;
    const acao = {
      editar: () => { editando = id; redesenhar(); },
      'cancelar-edicao': () => { editando = undefined; redesenhar(); },
      subir: () => acoes.aoMover(id, -1),
      descer: () => acoes.aoMover(id, 1),
      excluir: () => acoes.aoExcluir(id),
    }[botao.dataset.acao];
    acao?.();
  });

  class ErroDeCampo extends Error {
    constructor(mensagem, campo) {
      super(mensagem);
      this.campo = campo;
    }
  }

  function categoriaPeloId(id) {
    return ultimosDados.grupos.flatMap(({ categorias }) => categorias).find((categoria) => categoria.id === id);
  }

  const comparavel = (texto) => texto.trim().replace(/\s+/g, ' ').toLocaleLowerCase();

  /** Nome vazio só vale nas de fábrica (volta ao do idioma); repetido nunca vale. */
  function conferirNome(campo, { idQueMuda, nomeOriginal } = {}) {
    const nome = campo.value.trim();
    const nomeFinal = nome === '' ? nomeOriginal : nome;
    if (!nomeFinal) throw new ErroDeCampo(local.t('categorias.erroNome'), campo);
    const repetido = ultimosDados.grupos.flatMap(({ categorias }) => categorias)
      .some((categoria) => categoria.id !== idQueMuda && comparavel(categoria.nome) === comparavel(nomeFinal));
    if (repetido) throw new ErroDeCampo(local.t('categorias.erroNomeRepetido'), campo);
    return nome;
  }

  function lerNova(formulario) {
    const { nome, grupo, exemplos } = formulario.elements;
    return { nome: conferirNome(nome), grupo: grupo.value, exemplos: exemplos.value.trim() };
  }

  /** Nas de fábrica, o texto igual ao de fábrica não é guardado: assim ele continua acompanhando o idioma. */
  function lerEdicao(formulario, categoria) {
    const { nome, grupo, exemplos } = formulario.elements;
    const nomeDigitado = conferirNome(nome, { idQueMuda: categoria.id, nomeOriginal: categoria.nomeOriginal });
    const exemplosDigitados = exemplos.value.trim();
    const igualAoDeFabrica = (digitado, original) => original !== undefined && comparavel(digitado) === comparavel(original);
    return {
      nome: igualAoDeFabrica(nomeDigitado, categoria.nomeOriginal) ? '' : nomeDigitado,
      grupo: grupo ? grupo.value : undefined,
      exemplos: igualAoDeFabrica(exemplosDigitados, categoria.exemplosOriginais) ? '' : exemplosDigitados,
    };
  }

  /**
   * @param {{ grupos: Array<{ grupo: string, categorias: Array<{ id: string, nome: string, exemplos: string,
   *           nomeOriginal?: string, exemplosOriginais?: string, fixa: boolean }> }> }} dados
   */
  function renderizar(dados) {
    ultimosDados = dados;
    const existe = dados.grupos.some(({ categorias }) => categorias.some(({ id }) => id === editando));
    if (!existe) editando = undefined;
    const { t } = local;
    container.innerHTML = `
      <h2 class="titulo-da-tela">${t('categorias.titulo')}</h2>
      <p class="nota-rodape">${t('categorias.explicacao')}</p>
      ${secaoDaNova()}
      ${dados.grupos.map(secaoDoGrupo).join('')}`;
  }

  function redesenhar() {
    if (ultimosDados) renderizar(ultimosDados);
    container.querySelector('[data-formulario="editar"] input[name="nome"]')?.focus();
  }

  function seletorDeGrupo(grupoEscolhido, { travado = false } = {}) {
    const { t } = local;
    return `
      <label><span>${t('categorias.grupo')}</span>
        <select name="grupo" ${travado ? 'disabled' : ''}>${Object.values(GRUPO).map((grupo) =>
          `<option value="${grupo}" ${grupo === grupoEscolhido ? 'selected' : ''}>${t(`grupo.${grupo}`)} (${t(`grupo.${grupo}.descricao`)})</option>`).join('')}
        </select>
      </label>`;
  }

  function camposDeTexto({ nome = '', exemplos = '', nomeOriginal } = {}) {
    const { t } = local;
    return `
      <label><span>${t('categorias.nome')}</span>
        <input name="nome" value="${escaparHtml(nome)}" maxlength="${TAMANHO_MAXIMO_DO_NOME}" autocomplete="off"
               ${nomeOriginal ? `placeholder="${escaparHtml(nomeOriginal)}"` : `placeholder="${escaparHtml(t('categorias.exemploDeNome'))}"`}>
      </label>
      ${nomeOriginal && nome !== nomeOriginal ? `<p class="plano__detalhe">${t('categorias.nomeOriginal', { nome: escaparHtml(nomeOriginal) })}</p>` : ''}
      <label><span>${t('categorias.exemplos')}</span>
        <input name="exemplos" value="${escaparHtml(exemplos)}" maxlength="${TAMANHO_MAXIMO_DOS_EXEMPLOS}" autocomplete="off"
               placeholder="${escaparHtml(t('categorias.exemplosDica'))}">
      </label>`;
  }

  function secaoDaNova() {
    const { t } = local;
    return `
      <section class="cartao plano">
        <h3>${t('categorias.nova')}</h3>
        <form data-formulario="nova" class="plano__formulario plano__formulario--primeiro" novalidate>
          ${camposDeTexto()}
          ${seletorDeGrupo(GRUPO.DIA_A_DIA)}
          <p class="dialogo__erro" data-campo="erro" role="alert"></p>
          <button type="submit" class="botao-primario">${t('categorias.incluir')}</button>
        </form>
      </section>`;
  }

  function secaoDoGrupo({ grupo, categorias }) {
    const { t } = local;
    return `
      <section class="cartao plano">
        <p class="grupo-categoria grupo-categoria--${grupo}">
          <strong>${t(`grupo.${grupo}`)}</strong><small>${t(`grupo.${grupo}.descricao`)}</small>
        </p>
        <ul class="lista-plano lista-do-cadastro">
          ${categorias.length === 0 ? `<li class="lista-vazia">${t('categorias.grupoVazio')}</li>` : ''}
          ${categorias.map((categoria, posicao) => (categoria.id === editando
            ? itemEmEdicao(categoria, grupo)
            : item(categoria, { primeira: posicao === 0, ultima: posicao === categorias.length - 1 }))).join('')}
        </ul>
      </section>`;
  }

  function item(categoria, { primeira, ultima }) {
    const { t } = local;
    const nome = escaparHtml(categoria.nome);
    const botao = (acao, icone, rotulo, { desligado = false, classe = '' } = {}) => `
      <button type="button" class="botao-icone ${classe}" data-acao="${acao}" aria-label="${escaparHtml(rotulo)}" ${desligado ? 'disabled' : ''}>${icone}</button>`;
    return `
      <li class="item-plano item-categoria" data-id="${escaparHtml(categoria.id)}">
        <div class="item-plano__topo">
          <span class="item-categoria__texto"><strong>${nome}</strong>${categoria.exemplos ? `<small>${escaparHtml(categoria.exemplos)}</small>` : ''}</span>
          <span class="item-categoria__acoes">
            ${botao('subir', ICONE.subir, t('categorias.subir', { categoria: categoria.nome }), { desligado: primeira })}
            ${botao('descer', ICONE.descer, t('categorias.descer', { categoria: categoria.nome }), { desligado: ultima })}
            ${botao('editar', ICONE.editar, t('categorias.editar', { categoria: categoria.nome }))}
            ${categoria.fixa ? '' : botao('excluir', ICONE.excluir, t('lancamento.excluirItem', { descricao: categoria.nome }), { classe: 'botao-excluir' })}
          </span>
        </div>
        ${categoria.fixa ? `<span class="plano__detalhe">${t('categorias.fixa')}</span>` : ''}
      </li>`;
  }

  function itemEmEdicao(categoria, grupo) {
    const { t } = local;
    return `
      <li class="item-plano item-categoria" data-id="${escaparHtml(categoria.id)}">
        <form data-formulario="editar" class="plano__formulario plano__formulario--primeiro" novalidate>
          ${camposDeTexto(categoria)}
          ${seletorDeGrupo(grupo, { travado: categoria.fixa })}
          ${categoria.fixa ? `<p class="plano__detalhe">${t('categorias.fixa')}</p>` : ''}
          <p class="dialogo__erro" data-campo="erro" role="alert"></p>
          <div class="dialogo__acoes">
            <button type="button" class="botao-secundario" data-acao="cancelar-edicao">${t('dialogo.cancelar')}</button>
            <button type="submit" class="botao-primario">${t('categorias.salvar')}</button>
          </div>
        </form>
      </li>`;
  }

  return { renderizar };
}
