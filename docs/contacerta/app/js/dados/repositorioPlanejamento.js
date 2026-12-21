// Guarda o planejamento (tetos por categoria, reserva de emergência, objetivos e dívidas), separado dos meses.
// O armazenamento é injetado (localStorage no app, memória nos testes).
import { normalizarPlanejamento, planejamentoVazio } from '../dominio/planejamento.js';
import { ErroArmazenamento } from './repositorioOrcamento.js';

export const CHAVE_DO_PLANEJAMENTO = 'contacerta:planejamento';
const SUFIXO_DA_COPIA_ILEGIVEL = ':ilegivel';

/** @param {{ armazenamento: Pick<Storage, 'getItem' | 'setItem'> }} dependencias */
export function criarRepositorioPlanejamento({ armazenamento }) {
  let carregado;

  function obter() {
    carregado ??= ler();
    return carregado;
  }

  /** Conteúdo ilegível é guardado numa chave à parte (para não se perder de vez) e o planejamento recomeça vazio. */
  function ler() {
    const salvo = armazenamento.getItem(CHAVE_DO_PLANEJAMENTO);
    if (salvo === null) return planejamentoVazio();
    try {
      return normalizarPlanejamento(JSON.parse(salvo));
    } catch (erro) {
      console.warn('Planejamento ilegível; guardado à parte e recomeçado vazio.', erro);
      gravar(CHAVE_DO_PLANEJAMENTO + SUFIXO_DA_COPIA_ILEGIVEL, salvo);
      return planejamentoVazio();
    }
  }

  /** Grava primeiro e só então atualiza a memória: se a gravação falhar, a tela não mostra algo que não foi salvo. */
  function salvar(planejamento) {
    gravar(CHAVE_DO_PLANEJAMENTO, JSON.stringify(planejamento));
    carregado = planejamento;
  }

  function gravar(chave, conteudo) {
    try {
      armazenamento.setItem(chave, conteudo);
    } catch (erro) {
      throw new ErroArmazenamento('Não foi possível salvar o planejamento', erro);
    }
  }

  return { obter, salvar };
}
