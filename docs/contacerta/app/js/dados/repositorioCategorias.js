// Cadastro de categorias dos gastos. Sem mudança da pessoa, valem as categorias de fábrica, com os nomes do idioma.
import { categoriasIniciais, normalizarCategorias } from '../dominio/categorias.js';
import { criarRepositorioDeCadastro } from './repositorioDeCadastro.js';

export const CHAVE_DAS_CATEGORIAS = 'contacerta:categorias';

/** @param {{ armazenamento: Pick<Storage, 'getItem' | 'setItem'> }} dependencias */
export function criarRepositorioCategorias({ armazenamento }) {
  return criarRepositorioDeCadastro({
    armazenamento, chave: CHAVE_DAS_CATEGORIAS, nome: 'as categorias', criarIniciais: categoriasIniciais, normalizar: normalizarCategorias,
  });
}
