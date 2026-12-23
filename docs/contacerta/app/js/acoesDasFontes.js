import { incluirFonte, removerFonte, renomearFonte, usarFontes } from './dominio/fontes.js';
import { nomeDaFonte } from './ui/nomesDasFontes.js';

/**
 * O que a pessoa faz com as fontes de recebimento: incluir, renomear e excluir. Cada ação salva, passa o cadastro
 * novo para o app inteiro (`usarFontes`) e pede para a tela se redesenhar. Os lançamentos não são regravados ao
 * excluir: sem a fonte no cadastro, eles contam como salário.
 * Nome repetido é conferido pela tela, com `idDoNome`. Erros de armazenamento são tratados por quem chama.
 * @param {{ repositorio: { obter: () => object[], salvar: (fontes: object[]) => void }, gerarId: () => string,
 *           local: { t: Function }, confirmacao: { perguntar: Function }, aviso: { mostrar: Function }, aoSalvar: () => void }} dependencias
 */
export function criarAcoesDasFontes({ repositorio, gerarId, local, confirmacao, aviso, aoSalvar }) {
  function salvar(fontes, chaveDoAviso) {
    repositorio.salvar(fontes);
    usarFontes(fontes);
    aviso.mostrar(local.t(chaveDoAviso));
    aoSalvar();
  }

  /** @returns {string | undefined} o id da fonte que já aparece na tela com esse nome, sem diferença de maiúsculas */
  function idDoNome(nome) {
    const comparavel = (texto) => texto.trim().replace(/\s+/g, ' ').toLocaleLowerCase();
    return repositorio.obter().find(({ id }) => comparavel(nomeDaFonte(local, id)) === comparavel(nome))?.id;
  }

  /** @returns {string} o id da fonte com esse nome, criada agora se ainda não existia */
  function obterOuIncluir(nome) {
    const existente = idDoNome(nome);
    if (existente) return existente;
    const id = gerarId();
    salvar(incluirFonte(repositorio.obter(), { id, nome }), 'fontes.incluida');
    return id;
  }

  function renomear(id, nome) {
    salvar(renomearFonte(repositorio.obter(), id, nome), 'fontes.salva');
  }

  async function excluir(id) {
    const confirmou = await confirmacao.perguntar({
      texto: local.t('fontes.confirmarExclusao', { fonte: nomeDaFonte(local, id) }),
      rotuloDeConfirmar: local.t('confirmacao.excluir'),
    });
    if (confirmou) salvar(removerFonte(repositorio.obter(), id), 'fontes.excluida');
  }

  return { fontes: () => repositorio.obter(), idDoNome, obterOuIncluir, renomear, excluir };
}
