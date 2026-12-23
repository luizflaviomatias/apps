import { fonteDoLancamento } from '../dominio/fontes.js';
import { TIPO } from '../dominio/orcamento.js';
import { opcoesDeFonte } from './nomesDasFontes.js';

/**
 * Janela para trocar a fonte de um lançamento que já existe: de onde veio o recebimento ou com qual fonte o gasto é pago.
 * `abrir` devolve uma Promise com `{ fonte, nosProximosMeses }`, ou `undefined` se a pessoa cancelar.
 */
export function criarDialogoFonte(dialogo, { local }) {
  const formulario = dialogo.querySelector('form');
  const titulo = dialogo.querySelector('[data-campo="titulo"]');
  const rotulo = dialogo.querySelector('[data-campo="rotulo-fonte"]');
  const { fonte: campoDaFonte, proximos } = formulario.elements;
  let resolverAberto = () => {};

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const cancelou = evento.submitter?.value === 'cancelar';
    dialogo.close();
    resolverAberto(cancelou ? undefined : { fonte: campoDaFonte.value, nosProximosMeses: proximos.checked });
  });
  dialogo.addEventListener('cancel', () => resolverAberto(undefined));

  function abrir(lancamento) {
    const { descricao, tipo } = lancamento;
    const fonte = fonteDoLancamento(lancamento);
    titulo.textContent = descricao;
    rotulo.textContent = local.t(tipo === TIPO.RECEITA ? 'fontes.fonte' : 'fontes.pagarCom');
    campoDaFonte.innerHTML = opcoesDeFonte(local, fonte);
    campoDaFonte.value = fonte;
    proximos.checked = true;
    dialogo.showModal();
    campoDaFonte.focus();
    return new Promise((resolver) => { resolverAberto = resolver; });
  }

  return { abrir };
}
