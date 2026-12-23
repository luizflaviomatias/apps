// Cadastro das fontes de recebimento. Sem mudança da pessoa, só existe o salário.
import { fontesIniciais, normalizarFontes } from '../dominio/fontes.js';
import { criarRepositorioDeCadastro } from './repositorioDeCadastro.js';

export const CHAVE_DAS_FONTES = 'contacerta:fontes';

/** @param {{ armazenamento: Pick<Storage, 'getItem' | 'setItem'> }} dependencias */
export function criarRepositorioFontes({ armazenamento }) {
  return criarRepositorioDeCadastro({
    armazenamento, chave: CHAVE_DAS_FONTES, nome: 'as fontes de recebimento', criarIniciais: fontesIniciais, normalizar: normalizarFontes,
  });
}
