// Categorias dos gastos, em três grupos: o básico para viver, dia a dia e lazer, futuro e dívidas.
// As categorias de fábrica são a carga inicial do cadastro; a pessoa pode criar, renomear, trocar de grupo,
// reordenar e excluir (menu → Categorias). As de fábrica sem nome próprio usam o nome e os exemplos dos
// dicionários (categoria.*), e por isso acompanham o idioma; as criadas pela pessoa guardam o nome que ela digitou.

export const GRUPO = Object.freeze({ BASICO: 'basico', DIA_A_DIA: 'diaADia', FUTURO: 'futuro' });

/** As categorias de fábrica. Os identificadores ficam para sempre: estão nos lançamentos e nos tetos salvos. */
export const CATEGORIA = Object.freeze({
  CASA: 'casa',
  MERCADO: 'mercado',
  TRANSPORTE: 'transporte',
  SAUDE: 'saude',
  EDUCACAO: 'educacao',
  COMER_FORA: 'comerFora',
  LAZER: 'lazer',
  COMPRAS_PESSOAIS: 'comprasPessoais',
  DIVIDAS: 'dividas',
  GUARDAR_DINHEIRO: 'guardarDinheiro',
  RESERVA: 'reservaDeEmergencia',
  OBJETIVOS: 'objetivos',
});

/** O que vai para elas foi guardado, não gasto: é do próprio bolso para o futuro. */
export const CATEGORIAS_DE_DINHEIRO_GUARDADO = Object.freeze([CATEGORIA.RESERVA, CATEGORIA.OBJETIVOS, CATEGORIA.GUARDAR_DINHEIRO]);

/** A carga inicial do cadastro: os grupos na ordem em que aparecem na tela, cada um com as suas categorias. */
export const GRUPOS_DE_CATEGORIAS = Object.freeze([
  {
    grupo: GRUPO.BASICO,
    categorias: [CATEGORIA.CASA, CATEGORIA.MERCADO, CATEGORIA.TRANSPORTE, CATEGORIA.SAUDE, CATEGORIA.EDUCACAO],
  },
  { grupo: GRUPO.DIA_A_DIA, categorias: [CATEGORIA.COMER_FORA, CATEGORIA.LAZER, CATEGORIA.COMPRAS_PESSOAIS] },
  { grupo: GRUPO.FUTURO, categorias: [CATEGORIA.RESERVA, CATEGORIA.OBJETIVOS, CATEGORIA.DIVIDAS, CATEGORIA.GUARDAR_DINHEIRO] },
]);

export const TAMANHO_MAXIMO_DO_NOME = 40;
export const TAMANHO_MAXIMO_DOS_EXEMPLOS = 120;
const TAMANHO_MAXIMO_DO_ID = 64;
const GRUPOS = Object.values(GRUPO);

export class ErroCategoriaInvalida extends Error {
  constructor(detalhe) {
    super(`Categoria inválida: ${detalhe}`);
    this.name = 'ErroCategoriaInvalida';
  }
}

/** As categorias de fábrica na ordem da tela, sem nome próprio (o nome vem do idioma). */
export function categoriasIniciais() {
  return Object.freeze(GRUPOS_DE_CATEGORIAS.flatMap(({ grupo, categorias }) =>
    categorias.map((id) => Object.freeze({ id, grupo }))));
}

export function ehCategoriaDeFabrica(id) {
  return Object.values(CATEGORIA).includes(id);
}

/** As de dinheiro guardado não saem do cadastro nem mudam de grupo: são elas que separam o guardado do gasto. */
export function ehCategoriaFixa(id) {
  return CATEGORIAS_DE_DINHEIRO_GUARDADO.includes(id);
}

/** Formato de um identificador de categoria (de fábrica ou criada pela pessoa), sem olhar o cadastro. */
export function ehIdDeCategoria(valor) {
  return typeof valor === 'string' && valor.trim() !== '' && valor.length <= TAMANHO_MAXIMO_DO_ID;
}

/**
 * Uma categoria do cadastro. `nome` é obrigatório nas criadas pela pessoa; nas de fábrica, sem nome, vale o do idioma.
 * `exemplos` é opcional (texto curto do que entra nela).
 * @param {{ id: string, grupo: string, nome?: string, exemplos?: string }} dados
 */
export function criarCategoria({ id, grupo, nome, exemplos }) {
  if (!ehIdDeCategoria(id)) throw new ErroCategoriaInvalida(`id "${id}"`);
  if (!GRUPOS.includes(grupo)) throw new ErroCategoriaInvalida(`grupo "${grupo}"`);
  if (ehCategoriaFixa(id) && grupo !== GRUPO.FUTURO) throw new ErroCategoriaInvalida(`"${id}" fica sempre no grupo ${GRUPO.FUTURO}`);
  const nomeLimpo = textoLimpo(nome, TAMANHO_MAXIMO_DO_NOME, 'nome');
  if (nomeLimpo === '' && !ehCategoriaDeFabrica(id)) throw new ErroCategoriaInvalida('nome vazio');
  const exemplosLimpos = textoLimpo(exemplos, TAMANHO_MAXIMO_DOS_EXEMPLOS, 'exemplos');
  return Object.freeze({
    id, grupo, ...(nomeLimpo ? { nome: nomeLimpo } : {}), ...(exemplosLimpos ? { exemplos: exemplosLimpos } : {}),
  });
}

function textoLimpo(texto, tamanhoMaximo, campo) {
  if (texto === undefined || texto === null) return '';
  if (typeof texto !== 'string') throw new ErroCategoriaInvalida(`${campo} ${texto}`);
  const limpo = texto.trim().replace(/\s+/g, ' ');
  if (limpo.length > tamanhoMaximo) throw new ErroCategoriaInvalida(`${campo} com mais de ${tamanhoMaximo} letras`);
  return limpo;
}

/**
 * O cadastro salvo, conferido: itens ilegíveis e ids repetidos saem; as fixas que faltarem
 * entram no fim do grupo (cadastros salvos até a 3.19.0 não têm Reserva de emergência nem Objetivos).
 * Lista que não é lista é defeito de quem chama (o repositório guarda o conteúdo à parte e recomeça da carga inicial).
 */
export function normalizarCategorias(salvas) {
  if (!Array.isArray(salvas)) throw new ErroCategoriaInvalida('o cadastro não é uma lista');
  const lista = [];
  for (const item of salvas) {
    try {
      const categoria = criarCategoria(item ?? {});
      if (!lista.some(({ id }) => id === categoria.id)) lista.push(categoria);
    } catch (erro) {
      if (!(erro instanceof ErroCategoriaInvalida)) throw erro;
      console.warn('Categoria ilegível deixada de fora do cadastro.', erro);
    }
  }
  for (const fixa of CATEGORIAS_DE_DINHEIRO_GUARDADO) {
    if (!lista.some(({ id }) => id === fixa)) lista.push(criarCategoria({ id: fixa, grupo: GRUPO.FUTURO }));
  }
  return Object.freeze(lista);
}

/** Entra no fim do seu grupo. */
export function incluirCategoria(lista, dados) {
  const nova = criarCategoria(dados);
  if (lista.some(({ id }) => id === nova.id)) throw new ErroCategoriaInvalida(`id "${nova.id}" repetido`);
  return Object.freeze([...lista, nova]);
}

/** Troca nome, grupo e exemplos. Numa de fábrica, nome vazio volta ao nome do idioma. Mudando de grupo, vai para o fim dele. */
export function alterarCategoria(lista, id, alteracoes) {
  const indice = indiceDe(lista, id);
  const atual = lista[indice];
  const definidas = Object.fromEntries(Object.entries(alteracoes).filter(([, valor]) => valor !== undefined));
  const alterada = criarCategoria({ ...atual, ...definidas, id });
  const semEla = lista.filter((_, posicao) => posicao !== indice);
  if (alterada.grupo !== atual.grupo) return Object.freeze([...semEla, alterada]);
  return Object.freeze(lista.map((categoria, posicao) => (posicao === indice ? alterada : categoria)));
}

export function removerCategoria(lista, id) {
  indiceDe(lista, id);
  if (ehCategoriaFixa(id)) throw new ErroCategoriaInvalida(`"${id}" não pode ser excluída`);
  return Object.freeze(lista.filter((categoria) => categoria.id !== id));
}

/** Sobe (-1) ou desce (+1) uma posição dentro do próprio grupo; na ponta, fica onde está. */
export function moverCategoria(lista, id, deslocamento) {
  const indice = indiceDe(lista, id);
  const doMesmoGrupo = lista
    .map((categoria, posicao) => ({ categoria, posicao }))
    .filter(({ categoria }) => categoria.grupo === lista[indice].grupo);
  const ondeEsta = doMesmoGrupo.findIndex(({ posicao }) => posicao === indice);
  const vizinha = doMesmoGrupo[ondeEsta + Math.sign(deslocamento)];
  if (!vizinha) return lista;
  const nova = [...lista];
  [nova[indice], nova[vizinha.posicao]] = [nova[vizinha.posicao], nova[indice]];
  return Object.freeze(nova);
}

function indiceDe(lista, id) {
  const indice = lista.findIndex((categoria) => categoria.id === id);
  if (indice === -1) throw new ErroCategoriaInvalida(`"${id}" não está no cadastro`);
  return indice;
}

/** Os três grupos, sempre na ordem fixa (mesmo vazios), cada um com os ids das suas categorias na ordem do cadastro. */
export function agruparCategorias(lista) {
  return GRUPOS.map((grupo) => ({ grupo, categorias: lista.filter((categoria) => categoria.grupo === grupo).map(({ id }) => id) }));
}

// ── Cadastro em uso ─────────────────────────────────────────────────────────
// O app carrega o cadastro do aparelho uma vez ao abrir (e de novo a cada mudança); relatórios, listas e
// conferências leem daqui. Até lá (e nos testes), vale a carga inicial.
let categoriasDoCadastro = categoriasIniciais();

export function usarCategorias(lista) {
  categoriasDoCadastro = lista;
}

export function categoriasEmUso() {
  return categoriasDoCadastro;
}

export function categoriaEmUso(id) {
  return categoriasDoCadastro.find((categoria) => categoria.id === id);
}

export function gruposDeCategorias() {
  return agruparCategorias(categoriasDoCadastro);
}

/** Está no cadastro? Gasto com uma categoria que saiu do cadastro conta como sem categoria. */
export function ehCategoriaConhecida(id) {
  return categoriasDoCadastro.some((categoria) => categoria.id === id);
}
