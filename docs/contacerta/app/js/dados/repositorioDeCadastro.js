import { ErroArmazenamento } from './repositorioOrcamento.js';

const SUFIXO_DA_COPIA_ILEGIVEL = ':ilegivel';

/**
 * Guarda uma lista de cadastro (categorias, fontes) separada dos meses. O armazenamento é injetado
 * (localStorage no app, memória nos testes). Enquanto a pessoa não mexe no cadastro, nada é gravado e vale a carga inicial.
 * @param {{ armazenamento: Pick<Storage, 'getItem' | 'setItem'>, chave: string, nome: string,
 *           criarIniciais: () => object[], normalizar: (salvas: unknown) => object[] }} dependencias
 *   `nome` aparece nas mensagens de erro ("as categorias").
 */
export function criarRepositorioDeCadastro({ armazenamento, chave, nome, criarIniciais, normalizar }) {
  let carregadas;

  function obter() {
    carregadas ??= ler();
    return carregadas;
  }

  /** Conteúdo ilegível é guardado numa chave à parte (para não se perder de vez) e o cadastro volta à carga inicial. */
  function ler() {
    const salvo = armazenamento.getItem(chave);
    if (salvo === null) return criarIniciais();
    try {
      return normalizar(JSON.parse(salvo));
    } catch (erro) {
      console.warn(`Cadastro ilegível (${nome}); guardado à parte e recomeçado com a carga inicial.`, erro);
      gravar(chave + SUFIXO_DA_COPIA_ILEGIVEL, salvo);
      return criarIniciais();
    }
  }

  /** Grava primeiro e só então atualiza a memória: se a gravação falhar, a tela não mostra algo que não foi salvo. */
  function salvar(lista) {
    gravar(chave, JSON.stringify(lista));
    carregadas = lista;
  }

  function gravar(chaveDoConteudo, conteudo) {
    try {
      armazenamento.setItem(chaveDoConteudo, conteudo);
    } catch (erro) {
      throw new ErroArmazenamento(`Não foi possível salvar ${nome}`, erro);
    }
  }

  return { obter, salvar };
}
