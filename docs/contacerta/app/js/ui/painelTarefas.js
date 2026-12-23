import { SITUACAO_DA_TAREFA, organizarTarefas } from '../dominio/tarefas.js';
import { escaparHtml } from './formatacao.js';
import { ICONE } from './icones.js';

/**
 * Tela Tarefas, aberta pelo menu ou pelo botão da tela do mês: os botões Abertas e Concluídas (com a quantidade de cada)
 * escolhem a lista, e a escolha vai para `aoFiltrar`. O campo de tarefa nova fica só nas abertas, onde ela aparece.
 * As concluídas ficam riscadas e travadas, com o dia em que foram marcadas.
 * As classes são próprias (`campo-tarefa`, `campo-feita`), para não se confundirem com as dos lançamentos.
 */
export function criarPainelTarefas(container, { local, aoIncluir, aoRenomear, aoMarcarComoFeita, aoExcluir, aoFiltrar }) {
  let focarNovaTarefaAoRedesenhar = false;

  container.addEventListener('submit', (evento) => {
    if (!evento.target.matches('.nova-tarefa')) return;
    evento.preventDefault();
    focarNovaTarefaAoRedesenhar = true;
    aoIncluir(evento.target.elements.descricao.value);
  });
  container.addEventListener('change', (evento) => {
    const campo = evento.target;
    if (campo.matches('.campo-feita')) aoMarcarComoFeita(idDaTarefa(campo), campo.checked);
    if (campo.matches('.campo-tarefa')) aoRenomear(idDaTarefa(campo), campo.value);
  });
  /** A descrição é de uma linha só: Enter confirma, como nos campos dos lançamentos. */
  container.addEventListener('keydown', (evento) => {
    if (evento.key === 'Enter' && evento.target.matches('.campo-tarefa')) {
      evento.preventDefault();
      evento.target.blur();
    }
  });
  container.addEventListener('click', (evento) => {
    const filtro = evento.target.closest('button[data-situacao]');
    if (filtro) return aoFiltrar(filtro.dataset.situacao);
    const botao = evento.target.closest('button[data-acao="excluir-tarefa"]');
    if (botao) aoExcluir(idDaTarefa(botao));
  });

  /** @param {{ tarefas: object[], hoje: { ano: number, mes: number, dia: number }, situacao?: string }} dados */
  function renderizar({ tarefas, hoje, situacao = SITUACAO_DA_TAREFA.ABERTAS }) {
    const { t } = local;
    const listas = organizarTarefas(tarefas);
    const mostraAbertas = situacao === SITUACAO_DA_TAREFA.ABERTAS;
    const exibidas = listas[situacao];
    container.innerHTML = `
      <section class="quinzena tarefas" aria-label="${t('tarefas.titulo')}">
        <header class="quinzena__cabecalho"><h3>${t('tarefas.titulo')}</h3></header>
        <div class="escolhas filtro-tarefas" role="group" aria-label="${t('tarefas.filtro')}">
          ${Object.values(SITUACAO_DA_TAREFA).map((opcao) => `
          <button type="button" data-situacao="${opcao}" aria-pressed="${opcao === situacao}">${t(`tarefas.filtro.${opcao}`, { n: listas[opcao].length })}</button>`).join('')}
        </div>
        ${mostraAbertas ? formularioDaNovaTarefa(t) : ''}
        <ul class="lista-lancamentos">
          ${exibidas.length === 0 ? `<li class="lista-vazia">${t(mostraAbertas ? 'tarefas.nenhumaAberta' : 'tarefas.nenhumaConcluida')}</li>` : ''}
          ${exibidas.map((tarefa) => linhaDaTarefa(tarefa, hoje, local)).join('')}
        </ul>
      </section>`;
    if (focarNovaTarefaAoRedesenhar) container.querySelector('.nova-tarefa input')?.focus();
    focarNovaTarefaAoRedesenhar = false;
  }

  return { renderizar };
}

function formularioDaNovaTarefa(t) {
  return `
        <form class="nova-tarefa">
          <input name="descricao" maxlength="80" autocomplete="off" enterkeyhint="done"
                 placeholder="${t('tarefas.nova')}" aria-label="${t('tarefas.nova')}">
          <button class="botao-adicionar" aria-label="${t('tarefas.incluir')}" title="${t('tarefas.incluir')}">${ICONE.mais}</button>
        </form>`;
}

function linhaDaTarefa({ id, descricao, feitaEm }, hoje, local) {
  const { t } = local;
  const nome = escaparHtml(descricao);
  const feita = feitaEm !== undefined;
  return `
    <li class="tarefa ${feita ? 'tarefa--feita' : ''}" data-id="${escaparHtml(id)}">
      <input type="checkbox" class="campo-feita" aria-label="${t('tarefas.marcar', { descricao: nome })}" ${feita ? 'checked' : ''}>
      <textarea class="campo-tarefa" rows="1" maxlength="80" enterkeyhint="done"
                aria-label="${t('tarefas.descricao')}" ${feita ? 'disabled' : ''}>${nome}</textarea>
      ${feita ? `<span class="tarefa__detalhes"><span class="tarefa__data">${t('tarefas.concluidaEm', { data: local.formatarDiaCurto(feitaEm, hoje.ano) })}</span></span>` : ''}
      <button type="button" class="botao-icone botao-excluir" data-acao="excluir-tarefa"
              aria-label="${t('lancamento.excluirItem', { descricao: nome })}">${ICONE.excluir}</button>
    </li>`;
}

function idDaTarefa(elemento) {
  return elemento.closest('[data-id]').dataset.id;
}
