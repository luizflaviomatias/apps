import { ehCategoriaConhecida, gruposDeCategorias } from '../dominio/categorias.js';
import { escaparHtml } from './formatacao.js';
import { exemplosDaCategoria, nomeDaCategoria } from './nomesDasCategorias.js';

const CAMPO = 'categoria';
const SEM_CATEGORIA = '';

/**
 * Lista para escolher a categoria de um gasto: os três grupos, cada um com as categorias do cadastro e exemplos
 * do que entra em cada uma. A primeira opção é "Sem categoria" (marcada também quando a categoria saiu do cadastro).
 * Grupo sem categorias não aparece. Vai dentro de um `<form>`.
 */
export function listaDeCategorias(local, categoriaEscolhida) {
  const { t } = local;
  const marcada = ehCategoriaConhecida(categoriaEscolhida) ? categoriaEscolhida : SEM_CATEGORIA;
  const opcao = (valor, nome, exemplos = '') => `
    <label class="opcao-categoria">
      <input type="radio" name="${CAMPO}" value="${escaparHtml(valor)}" ${valor === marcada ? 'checked' : ''}>
      <span><strong>${escaparHtml(nome)}</strong>${exemplos ? `<small>${escaparHtml(exemplos)}</small>` : ''}</span>
    </label>`;
  return `
    ${opcao(SEM_CATEGORIA, t('categoria.nenhuma'))}
    ${gruposDeCategorias().filter(({ categorias }) => categorias.length > 0).map(({ grupo, categorias }) => `
      <p class="grupo-categoria grupo-categoria--${grupo}">
        <strong>${t(`grupo.${grupo}`)}</strong><small>${t(`grupo.${grupo}.descricao`)}</small>
      </p>
      ${categorias.map((categoria) => opcao(categoria, nomeDaCategoria(local, categoria), exemplosDaCategoria(local, categoria))).join('')}`).join('')}`;
}

/** A categoria marcada na lista, ou `undefined` para "Sem categoria". */
export function categoriaMarcada(formulario) {
  const marcada = formulario.querySelector(`input[name="${CAMPO}"]:checked`);
  return marcada && marcada.value !== SEM_CATEGORIA ? marcada.value : undefined;
}
