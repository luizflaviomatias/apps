// Lojas já lidas em cupons, pelo CNPJ: o nome que a pessoa deixou, o CNAE e a categoria usada da última vez.
// É a memória que deixa a próxima leitura da mesma loja sem internet e já com a categoria certa.
import { ErroArmazenamento } from './repositorioOrcamento.js';

export const CHAVE_DAS_LOJAS = 'contacerta:lojas';

/** @param {{ armazenamento: Pick<Storage, 'getItem' | 'setItem'> }} dependencias */
export function criarRepositorioLojas({ armazenamento }) {
  function lerTodas() {
    try {
      const salvas = JSON.parse(armazenamento.getItem(CHAVE_DAS_LOJAS) ?? '{}');
      return salvas !== null && typeof salvas === 'object' && !Array.isArray(salvas) ? salvas : {};
    } catch (erro) {
      console.warn('Lojas guardadas ilegíveis; a leitura de cupons recomeça sem elas.', erro);
      return {};
    }
  }

  return {
    /** @returns {{ nome?: string, cnae?: string, categoria?: string } | undefined} */
    obter: (cnpj) => lerTodas()[cnpj],
    /** Junta o que veio ao que já se sabia da loja; campo `undefined` não apaga o anterior. */
    lembrar(cnpj, { nome, cnae, categoria }) {
      const todas = lerTodas();
      const definidos = Object.fromEntries(Object.entries({ nome, cnae, categoria }).filter(([, valor]) => valor !== undefined));
      todas[cnpj] = { ...todas[cnpj], ...definidos };
      try {
        armazenamento.setItem(CHAVE_DAS_LOJAS, JSON.stringify(todas));
      } catch (erro) {
        throw new ErroArmazenamento('Não foi possível guardar a loja', erro);
      }
    },
  };
}
