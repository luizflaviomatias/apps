// Guarda o cadastro de categorias dos gastos, separado dos meses. O armazenamento é injetado
// (localStorage no app, memória nos testes). Enquanto a pessoa não mexe no cadastro, nada é gravado e vale a
// carga inicial (as dez categorias de fábrica, com os nomes do idioma).
import { categoriasIniciais, normalizarCategorias } from '../dominio/categorias.js';
import { ErroArmazenamento } from './repositorioOrcamento.js';

export const CHAVE_DAS_CATEGORIAS = 'contacerta:categorias';
const SUFIXO_DA_COPIA_ILEGIVEL = ':ilegivel';

/** @param {{ armazenamento: Pick<Storage, 'getItem' | 'setItem'> }} dependencias */
export function criarRepositorioCategorias({ armazenamento }) {
  let carregadas;

  function obter() {
    carregadas ??= ler();
    return carregadas;
  }

  /** Conteúdo ilegível é guardado numa chave à parte (para não se perder de vez) e o cadastro volta à carga inicial. */
  function ler() {
    const salvo = armazenamento.getItem(CHAVE_DAS_CATEGORIAS);
    if (salvo === null) return categoriasIniciais();
    try {
      return normalizarCategorias(JSON.parse(salvo));
    } catch (erro) {
      console.warn('Cadastro de categorias ilegível; guardado à parte e recomeçado com as categorias iniciais.', erro);
      gravar(CHAVE_DAS_CATEGORIAS + SUFIXO_DA_COPIA_ILEGIVEL, salvo);
      return categoriasIniciais();
    }
  }

  /** Grava primeiro e só então atualiza a memória: se a gravação falhar, a tela não mostra algo que não foi salvo. */
  function salvar(categorias) {
    gravar(CHAVE_DAS_CATEGORIAS, JSON.stringify(categorias));
    carregadas = categorias;
  }

  function gravar(chave, conteudo) {
    try {
      armazenamento.setItem(chave, conteudo);
    } catch (erro) {
      throw new ErroArmazenamento('Não foi possível salvar as categorias', erro);
    }
  }

  return { obter, salvar };
}
