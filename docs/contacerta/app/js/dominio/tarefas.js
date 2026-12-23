// Lista de tarefas: fica fora do calendário e vale para qualquer mês aberto.
// As funções não alteram a lista recebida: devolvem uma lista nova.

export class ErroTarefaInvalida extends Error {
  constructor(detalhe) {
    super(`Tarefa inválida: ${detalhe}`);
    this.name = 'ErroTarefaInvalida';
  }
}

/**
 * @param {{ id: string, descricao: string, feitaEm?: { ano: number, mes: number, dia: number } }} dados
 * `feitaEm` existe só nas tarefas concluídas: o dia em que a pessoa marcou a caixa (mês de 0 a 11).
 * Tarefas salvas até a 3.19.0 trazem também `categoria` (pessoal ou profissional), que é deixada de lado.
 */
export function criarTarefa({ id, descricao, feitaEm }) {
  const descricaoLimpa = String(descricao ?? '').trim();
  if (!id) throw new ErroTarefaInvalida('id ausente');
  if (descricaoLimpa === '') throw new ErroTarefaInvalida('descrição vazia');
  if (feitaEm !== undefined && !ehDiaValido(feitaEm)) throw new ErroTarefaInvalida(`dia de conclusão ${JSON.stringify(feitaEm)}`);
  const tarefa = { id, descricao: descricaoLimpa };
  if (feitaEm) tarefa.feitaEm = { ano: feitaEm.ano, mes: feitaEm.mes, dia: feitaEm.dia };
  return tarefa;
}

export function estaFeita(tarefa) {
  return tarefa.feitaEm !== undefined;
}

/** A tarefa nova entra no fim das abertas. */
export function incluirTarefa(tarefas, tarefa) {
  return [...tarefas, tarefa];
}

export function renomearTarefa(tarefas, id, descricao) {
  return alterarTarefa(tarefas, id, (tarefa) => ({ ...tarefa, descricao }));
}

export function concluirTarefa(tarefas, id, dia) {
  return alterarTarefa(tarefas, id, (tarefa) => ({ ...tarefa, feitaEm: dia }));
}

export function reabrirTarefa(tarefas, id) {
  return alterarTarefa(tarefas, id, ({ feitaEm, ...aberta }) => aberta);
}

export function removerTarefa(tarefas, id) {
  return tarefas.filter((tarefa) => tarefa.id !== id);
}

/**
 * As duas listas da tela: as abertas, na ordem em que foram incluídas, e as concluídas,
 * da mais recente para a mais antiga.
 */
export function organizarTarefas(tarefas) {
  return {
    abertas: tarefas.filter((tarefa) => !estaFeita(tarefa)),
    concluidas: tarefas.filter(estaFeita).sort((uma, outra) => numeroDoDia(outra.feitaEm) - numeroDoDia(uma.feitaEm)),
  };
}

/** Qual das duas listas a tela Tarefas mostra. */
export const SITUACAO_DA_TAREFA = Object.freeze({ ABERTAS: 'abertas', CONCLUIDAS: 'concluidas' });

function alterarTarefa(tarefas, id, alteracao) {
  if (!tarefas.some((tarefa) => tarefa.id === id)) throw new ErroTarefaInvalida(`id "${id}" não encontrado`);
  return tarefas.map((tarefa) => (tarefa.id === id ? criarTarefa(alteracao(tarefa)) : tarefa));
}

/** 2026-11-26 → 20261026 (mês de 0 a 11): números que ordenam como as datas. */
function numeroDoDia({ ano, mes, dia }) {
  return ano * 10000 + mes * 100 + dia;
}

function ehDiaValido(dia) {
  return Number.isInteger(dia?.ano) && Number.isInteger(dia?.mes) && Number.isInteger(dia?.dia)
    && dia.mes >= 0 && dia.mes <= 11 && dia.dia >= 1 && dia.dia <= 31;
}
