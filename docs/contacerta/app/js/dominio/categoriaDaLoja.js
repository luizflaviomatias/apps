// Em que categoria entra o gasto de uma loja. Cadeia de tentativas, da mais pessoal à mais genérica:
// 1. a categoria que a pessoa usou da última vez nessa loja;
// 2. a categoria de fábrica do ramo da loja (pelo CNAE);
// 3. uma categoria do cadastro com o nome do ramo (ou que cite o ramo nos exemplos);
// 4. uma categoria nova com o nome e o grupo do ramo — só uma sugestão: quem chama cria ao salvar.
// Sem ramo conhecido e sem lembrança: sem categoria.
import { normalizarParaBusca } from './textoParaBusca.js';

/**
 * @param {{ categoriaLembrada?: string, ramo?: { categoriaDeFabrica?: string, grupo: string },
 *           nomeDoRamo?: string, categorias: Array<{ id: string, exemplos?: string }>,
 *           nomeDaCategoria: (id: string) => string }} contexto
 * @returns {{ categoria?: string, nova?: { nome: string, grupo: string } }}
 */
export function escolherCategoriaDaLoja(contexto) {
  for (const tentativa of TENTATIVAS) {
    const escolha = tentativa(contexto);
    if (escolha) return escolha;
  }
  return {};
}

const estaNoCadastro = (categorias, id) => id !== undefined && categorias.some((categoria) => categoria.id === id);

function lembrada({ categoriaLembrada, categorias }) {
  return estaNoCadastro(categorias, categoriaLembrada) ? { categoria: categoriaLembrada } : undefined;
}

function deFabrica({ ramo, categorias }) {
  return estaNoCadastro(categorias, ramo?.categoriaDeFabrica) ? { categoria: ramo.categoriaDeFabrica } : undefined;
}

function peloNome({ ramo, nomeDoRamo, categorias, nomeDaCategoria }) {
  if (!ramo || !nomeDoRamo) return undefined;
  const procurado = singular(normalizarParaBusca(nomeDoRamo));
  const citaNosExemplos = new RegExp(`\\b${procurado.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}s?\\b`);
  const achada = categorias.find(({ id }) => singular(normalizarParaBusca(nomeDaCategoria(id))) === procurado)
    ?? categorias.find(({ exemplos }) => citaNosExemplos.test(normalizarParaBusca(exemplos)));
  return achada ? { categoria: achada.id } : undefined;
}

/** "Pets" e "Pet" são a mesma categoria. */
const singular = (nome) => nome.replace(/s$/, '');

function nova({ ramo, nomeDoRamo }) {
  return ramo && nomeDoRamo ? { nova: Object.freeze({ nome: nomeDoRamo, grupo: ramo.grupo }) } : undefined;
}

const TENTATIVAS = Object.freeze([lembrada, deFabrica, peloNome, nova]);
