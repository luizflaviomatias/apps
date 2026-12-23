import { FONTE_PADRAO, TAMANHO_MAXIMO_DO_NOME_DA_FONTE } from '../dominio/fontes.js';
import { escaparHtml } from './formatacao.js';
import { ICONE } from './icones.js';
import { nomeDaFonte } from './nomesDasFontes.js';

/**
 * Tela "Fontes de recebimento": incluir, renomear e excluir. O salário é a fonte padrão e não muda.
 * Nome vazio ou repetido é conferido aqui (`idDoNome` diz de quem é o nome), sem perder o que a pessoa digitou.
 * @param {{ local: object, idDoNome: (nome: string) => string | undefined,
 *           aoIncluir: Function, aoRenomear: Function, aoExcluir: Function }} dependencias
 */
export function criarTelaFontes(container, { local, idDoNome, aoIncluir, aoRenomear, aoExcluir }) {
  let editando;
  let fontesNaTela = [];

  container.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const formulario = evento.target;
    const campo = formulario.elements.nome;
    const id = formulario.closest('[data-id]')?.dataset.id;
    const chaveDoErro = erroNoNome(campo.value, id);
    if (chaveDoErro) {
      formulario.querySelector('[data-campo="erro"]').textContent = local.t(chaveDoErro);
      return campo.focus();
    }
    if (id === undefined) return aoIncluir(campo.value);
    editando = undefined;
    return aoRenomear(id, campo.value);
  });
  container.addEventListener('click', (evento) => {
    const botao = evento.target.closest('button[data-acao]');
    if (!botao) return;
    const id = botao.closest('[data-id]').dataset.id;
    if (botao.dataset.acao === 'excluir') return aoExcluir(id);
    editando = botao.dataset.acao === 'editar' ? id : undefined;
    renderizar({ fontes: fontesNaTela });
    container.querySelector('[data-id] input[name="nome"]')?.focus();
  });

  function erroNoNome(nome, idQueMuda) {
    if (nome.trim() === '') return 'fontes.erroNome';
    const dono = idDoNome(nome);
    return dono !== undefined && dono !== idQueMuda ? 'fontes.erroNomeRepetido' : undefined;
  }

  /** @param {{ fontes: Array<{ id: string }> }} dados */
  function renderizar({ fontes }) {
    fontesNaTela = fontes;
    const { t } = local;
    container.innerHTML = `
      <h2 class="titulo-da-tela">${t('fontes.titulo')}</h2>
      <p class="nota-rodape">${t('fontes.explicacao')}</p>
      <section class="cartao plano">
        <h3>${t('fontes.nova')}</h3>
        <form class="plano__formulario plano__formulario--primeiro" novalidate>
          ${campoDoNome('')}
          <button type="submit" class="botao-primario">${t('fontes.incluir')}</button>
        </form>
      </section>
      <section class="cartao plano">
        <ul class="lista-plano lista-do-cadastro">
          ${fontes.map(({ id }) => (id === editando ? itemEmEdicao(id) : item(id))).join('')}
        </ul>
      </section>`;
  }

  function campoDoNome(nome) {
    const { t } = local;
    return `
          <label><span>${t('categorias.nome')}</span>
            <input name="nome" value="${escaparHtml(nome)}" maxlength="${TAMANHO_MAXIMO_DO_NOME_DA_FONTE}" autocomplete="off"
                   placeholder="${escaparHtml(t('fontes.exemploDeNome'))}">
          </label>
          <p class="dialogo__erro" data-campo="erro" role="alert"></p>`;
  }

  function item(id) {
    const { t } = local;
    const nome = nomeDaFonte(local, id);
    const ehPadrao = id === FONTE_PADRAO;
    return `
      <li class="item-plano item-categoria" data-id="${escaparHtml(id)}">
        <div class="item-plano__topo">
          <span class="item-categoria__texto"><strong>${escaparHtml(nome)}</strong>${ehPadrao ? `<small>${t('fontes.padrao')}</small>` : ''}</span>
          ${ehPadrao ? '' : `
          <span class="item-categoria__acoes">
            <button type="button" class="botao-icone" data-acao="editar" aria-label="${escaparHtml(t('categorias.editar', { categoria: nome }))}">${ICONE.editar}</button>
            <button type="button" class="botao-icone botao-excluir" data-acao="excluir" aria-label="${escaparHtml(t('lancamento.excluirItem', { descricao: nome }))}">${ICONE.excluir}</button>
          </span>`}
        </div>
      </li>`;
  }

  function itemEmEdicao(id) {
    const { t } = local;
    return `
      <li class="item-plano item-categoria" data-id="${escaparHtml(id)}">
        <form class="plano__formulario plano__formulario--primeiro" novalidate>
          ${campoDoNome(nomeDaFonte(local, id))}
          <div class="dialogo__acoes">
            <button type="button" class="botao-secundario" data-acao="cancelar-edicao">${t('dialogo.cancelar')}</button>
            <button type="submit" class="botao-primario">${t('categorias.salvar')}</button>
          </div>
        </form>
      </li>`;
  }

  return { renderizar };
}
