import {
  alterarCategoria, criarCategoria, incluirCategoria, moverCategoria, removerCategoria, usarCategorias,
} from './dominio/categorias.js';
import { MESES_NO_ANO, retirarCategorias } from './dominio/orcamento.js';
import { removerTeto } from './dominio/planejamento.js';
import { ErroAnoCorrompido } from './dados/repositorioOrcamento.js';
import { nomeDaCategoria, nomeOriginalDaCategoria } from './ui/nomesDasCategorias.js';

/** Já existe outra categoria com esse nome (do jeito que aparece na tela, sem diferença de maiúsculas). */
export class ErroNomeDeCategoriaRepetido extends Error {
  constructor(nome) {
    super(`Já existe uma categoria chamada "${nome}"`);
    this.name = 'ErroNomeDeCategoriaRepetido';
  }
}

/**
 * O que a pessoa faz na tela Categorias: incluir, alterar (nome, grupo e exemplos), reordenar e excluir.
 * Cada ação salva, passa o cadastro novo para o app inteiro (`usarCategorias`) e pede para a tela se redesenhar.
 * Excluir tira a categoria dos gastos já lançados (eles ficam sem categoria) e apaga o teto dela.
 * Erros de armazenamento são tratados por quem chama.
 * @param {{ repositorio: { obter: () => object[], salvar: (categorias: object[]) => void },
 *           repositorioOrcamento: { obterAno: Function, salvarMes: Function },
 *           repositorioPlanejamento: { obter: () => object, salvar: (planejamento: object) => void },
 *           anosSalvos: () => number[], gerarId: () => string, local: { t: Function },
 *           confirmacao: { perguntar: Function }, aviso: { mostrar: Function }, aoSalvar: () => void }} dependencias
 */
export function criarAcoesDasCategorias({
  repositorio, repositorioOrcamento, repositorioPlanejamento, anosSalvos, gerarId, local, confirmacao, aviso, aoSalvar,
}) {
  usarCategorias(repositorio.obter());

  function salvar(categorias, chaveDoAviso) {
    repositorio.salvar(categorias);
    usarCategorias(categorias);
    if (chaveDoAviso) aviso.mostrar(local.t(chaveDoAviso));
    aoSalvar();
  }

  /**
   * @param {{ nome: string, grupo: string, exemplos?: string }} dados
   * @returns {string} o id da categoria criada
   */
  function incluir(dados) {
    const nova = criarCategoria({ ...dados, id: gerarId() });
    conferirNome(nova.nome);
    salvar(incluirCategoria(repositorio.obter(), nova), 'categorias.incluida');
    return nova.id;
  }

  /** @param {{ nome?: string, grupo?: string, exemplos?: string }} alteracoes */
  function alterar(id, alteracoes) {
    const novas = alterarCategoria(repositorio.obter(), id, alteracoes);
    const alterada = novas.find((categoria) => categoria.id === id);
    conferirNome(alterada.nome ?? nomeOriginalDaCategoria(local, id), id);
    salvar(novas, 'categorias.salva');
  }

  function mover(id, deslocamento) {
    const atuais = repositorio.obter();
    const novas = moverCategoria(atuais, id, deslocamento);
    if (novas !== atuais) salvar(novas);
  }

  /** Pergunta antes, dizendo quantos gastos lançados ficam sem categoria. */
  async function excluir(id) {
    const categorias = repositorio.obter();
    if (!categorias.some((categoria) => categoria.id === id)) return;
    const nome = nomeDaCategoria(local, id);
    const emUso = contarGastosDaCategoria(id);
    const confirmou = await confirmacao.perguntar({
      texto: emUso === 0
        ? local.t('categorias.confirmarExclusaoSemUso', { categoria: nome })
        : local.t('categorias.confirmarExclusao', { categoria: nome, n: emUso }),
      rotuloDeConfirmar: local.t('confirmacao.excluir'),
    });
    if (!confirmou) return;
    const novas = removerCategoria(repositorio.obter(), id);
    retirarDosAnosSalvos(id);
    repositorioPlanejamento.salvar(removerTeto(repositorioPlanejamento.obter(), id));
    salvar(novas, 'categorias.excluida');
  }

  /** Outra categoria já aparece na tela com esse nome? */
  function conferirNome(nome, idQueMuda) {
    const comparavel = (texto) => texto.trim().toLocaleLowerCase();
    const repetido = repositorio.obter()
      .some((categoria) => categoria.id !== idQueMuda && comparavel(nomeDaCategoria(local, categoria.id)) === comparavel(nome));
    if (repetido) throw new ErroNomeDeCategoriaRepetido(nome);
  }

  /** Ano ilegível fica de fora: a tela do mês já oferece recomeçar só ele. */
  function* mesesSalvos() {
    for (const ano of anosSalvos()) {
      let meses;
      try {
        meses = repositorioOrcamento.obterAno(ano);
      } catch (erro) {
        if (!(erro instanceof ErroAnoCorrompido)) throw erro;
        continue;
      }
      for (let mes = 0; mes < MESES_NO_ANO; mes += 1) yield { ano, mes, lancamentos: meses[mes] };
    }
  }

  function contarGastosDaCategoria(id) {
    let total = 0;
    for (const { lancamentos } of mesesSalvos()) total += lancamentos.filter((lancamento) => lancamento.categoria === id).length;
    return total;
  }

  function retirarDosAnosSalvos(id) {
    for (const { ano, mes, lancamentos } of [...mesesSalvos()]) {
      if (!lancamentos.some((lancamento) => lancamento.categoria === id)) continue;
      repositorioOrcamento.salvarMes(ano, mes, retirarCategorias(lancamentos, (categoria) => categoria === id));
    }
  }

  return { categorias: () => repositorio.obter(), incluir, alterar, mover, excluir };
}
