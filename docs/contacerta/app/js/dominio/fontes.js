// Fontes de recebimento: de onde o dinheiro entra (salário, freela, aluguel) e com qual delas cada gasto é pago.
// O salário é a fonte padrão: está sempre no cadastro e vale para todo lançamento sem fonte, inclusive os salvos
// antes de existirem fontes e os de uma fonte que foi excluída.

export const FONTE_PADRAO = 'salario';
export const TAMANHO_MAXIMO_DO_NOME_DA_FONTE = 40;
const TAMANHO_MAXIMO_DO_ID = 64;

export class ErroFonteInvalida extends Error {
  constructor(detalhe) {
    super(`Fonte de recebimento inválida: ${detalhe}`);
    this.name = 'ErroFonteInvalida';
  }
}

/** O nome do salário não é guardado: vem do idioma. */
const SALARIO = Object.freeze({ id: FONTE_PADRAO });

export function fontesIniciais() {
  return Object.freeze([SALARIO]);
}

/** Só o formato, sem olhar o cadastro. */
export function ehIdDeFonte(valor) {
  return typeof valor === 'string' && valor.trim() !== '' && valor.length <= TAMANHO_MAXIMO_DO_ID;
}

/** Uma fonte criada pela pessoa. */
export function criarFonte({ id, nome }) {
  if (!ehIdDeFonte(id) || id === FONTE_PADRAO) throw new ErroFonteInvalida(`id "${id}"`);
  const nomeLimpo = typeof nome === 'string' ? nome.trim().replace(/\s+/g, ' ') : '';
  if (nomeLimpo === '' || nomeLimpo.length > TAMANHO_MAXIMO_DO_NOME_DA_FONTE) throw new ErroFonteInvalida(`nome "${nome}"`);
  return Object.freeze({ id, nome: nomeLimpo });
}

/** O cadastro salvo, conferido: o salário vem sempre primeiro; itens ilegíveis e ids repetidos saem. */
export function normalizarFontes(salvas) {
  if (!Array.isArray(salvas)) throw new ErroFonteInvalida('o cadastro não é uma lista');
  const lista = [SALARIO];
  for (const item of salvas) {
    if (lista.some(({ id }) => id === item?.id)) continue;
    try {
      lista.push(criarFonte(item ?? {}));
    } catch (erro) {
      if (!(erro instanceof ErroFonteInvalida)) throw erro;
      console.warn('Fonte ilegível deixada de fora do cadastro.', erro);
    }
  }
  return Object.freeze(lista);
}

export function incluirFonte(lista, dados) {
  const nova = criarFonte(dados);
  if (lista.some(({ id }) => id === nova.id)) throw new ErroFonteInvalida(`id "${nova.id}" repetido`);
  return Object.freeze([...lista, nova]);
}

export function renomearFonte(lista, id, nome) {
  conferirQuePodeMudar(lista, id);
  return Object.freeze(lista.map((fonte) => (fonte.id === id ? criarFonte({ id, nome }) : fonte)));
}

export function removerFonte(lista, id) {
  conferirQuePodeMudar(lista, id);
  return Object.freeze(lista.filter((fonte) => fonte.id !== id));
}

function conferirQuePodeMudar(lista, id) {
  if (id === FONTE_PADRAO) throw new ErroFonteInvalida('o salário fica sempre no cadastro');
  if (!lista.some((fonte) => fonte.id === id)) throw new ErroFonteInvalida(`"${id}" não está no cadastro`);
}

// ── Cadastro em uso ─────────────────────────────────────────────────────────
// Como nas categorias: o app carrega o cadastro ao abrir e a cada mudança; telas e resumos leem daqui.
let fontesDoCadastro = fontesIniciais();

export function usarFontes(lista) {
  fontesDoCadastro = lista;
}

export function fontesEmUso() {
  return fontesDoCadastro;
}

/** Só com o salário não há o que escolher nem o que separar nos resumos. */
export function temVariasFontes() {
  return fontesDoCadastro.length > 1;
}

/** @param {{ fonte?: string }} lancamento @returns {string} o id de uma fonte do cadastro */
export function fonteDoLancamento({ fonte }) {
  return fontesDoCadastro.some(({ id }) => id === fonte) ? fonte : FONTE_PADRAO;
}
