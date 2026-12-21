import { categoriaEmUso, ehCategoriaDeFabrica, ehCategoriaFixa, gruposDeCategorias } from '../dominio/categorias.js';

/**
 * Nome de uma categoria do cadastro, em texto puro (quem põe no HTML escapa). De fábrica sem nome próprio: o do idioma.
 * Sem categoria, ou com uma que saiu do cadastro: "Sem categoria".
 */
export function nomeDaCategoria({ t }, id) {
  const categoria = id === undefined ? undefined : categoriaEmUso(id);
  if (!categoria) return t('categoria.nenhuma');
  return categoria.nome ?? t(`categoria.${categoria.id}`);
}

/** O nome que a categoria de fábrica tem no idioma, mesmo depois de renomeada (para a pessoa poder voltar a ele). */
export function nomeOriginalDaCategoria({ t }, id) {
  return ehCategoriaDeFabrica(id) ? t(`categoria.${id}`) : undefined;
}

/** Exemplos do que entra na categoria, em texto puro; sem exemplos, texto vazio. */
export function exemplosDaCategoria({ t }, id) {
  const categoria = categoriaEmUso(id);
  if (!categoria) return '';
  if (categoria.exemplos) return categoria.exemplos;
  return ehCategoriaDeFabrica(categoria.id) ? t(`categoria.${categoria.id}.exemplos`) : '';
}

/**
 * O cadastro como a tela Categorias mostra: os três grupos, cada um com nome, exemplos e, nas de fábrica,
 * o nome e os exemplos originais do idioma (para a pessoa poder voltar a eles).
 */
export function descreverCadastro(local) {
  return gruposDeCategorias().map(({ grupo, categorias }) => ({
    grupo,
    categorias: categorias.map((id) => ({
      id,
      nome: nomeDaCategoria(local, id),
      exemplos: exemplosDaCategoria(local, id),
      nomeOriginal: nomeOriginalDaCategoria(local, id),
      exemplosOriginais: ehCategoriaDeFabrica(id) ? local.t(`categoria.${id}.exemplos`) : undefined,
      fixa: ehCategoriaFixa(id),
    })),
  }));
}
