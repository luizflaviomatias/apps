// Teste grátis: os primeiros dias de uso, antes da assinatura. Conta só no aparelho, sem conta nem cartão.
import { CHAVES_DA_IDENTIDADE } from './dominio/backup.js';

export const DIAS_DE_TESTE = 7;

const DIA_EM_MS = 24 * 60 * 60 * 1000;

/**
 * O início fica junto da identidade do aparelho: volta com o Backup do Google, e reinstalar o app não recomeça o teste.
 * @param {{ armazenamento: Pick<Storage, 'getItem' | 'setItem'>, agora?: () => number }} dependencias
 */
export function criarTesteGratis({ armazenamento, agora = Date.now }) {
  /** Data ilegível ou no futuro (o relógio estava errado e foi corrigido) recomeça agora. */
  function inicioDoTeste() {
    const salvo = Number(armazenamento.getItem(CHAVES_DA_IDENTIDADE.inicioDoTeste) ?? Number.NaN);
    if (salvo <= agora()) return salvo;
    const inicio = agora();
    armazenamento.setItem(CHAVES_DA_IDENTIDADE.inicioDoTeste, String(inicio));
    return inicio;
  }

  /** Na primeira vez, começa o teste. O dia em curso conta: no último, falta 1; depois do fim, 0. */
  function comecarOuContinuar() {
    const fim = inicioDoTeste() + DIAS_DE_TESTE * DIA_EM_MS;
    return Math.max(0, Math.ceil((fim - agora()) / DIA_EM_MS));
  }

  return { comecarOuContinuar };
}
