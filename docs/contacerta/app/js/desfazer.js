// "Desfazer" depois de excluir, copiar ou mudar vários meses: guarda como tudo estava e devolve, se a pessoa pedir.
import { ErroAnoCorrompido } from './dados/repositorioOrcamento.js';

/** Em volta de hoje, até onde uma ação pode mexer em anos já salvos. */
const ANOS_GUARDADOS = Object.freeze({ antesDeHoje: 50, depoisDeHoje: 100 });

/**
 * Uso: `const ponto = marcar()` antes da ação e `oferecer(ponto, texto)` depois de salvar.
 * A próxima mudança que a pessoa fizer retira a oferta (`retirar`): desfazer nunca apaga algo feito depois.
 * @param {{ repositorio: object, repositorioDoPlanejamento: object, hoje: () => { ano: number }, aviso: object, local: object,
 *           aoDesfazer: () => void }} dependencias
 */
export function criarDesfazer({ repositorio, repositorioDoPlanejamento, hoje, aviso, local, aoDesfazer }) {
  let esconderOferta = () => {};

  /** @param {number[]} anosEnvolvidos anos que a ação pode criar: nascem antes dela, para o "desfazer" saber como eram */
  function marcar(anosEnvolvidos = []) {
    for (const ano of anosEnvolvidos) lerAno(ano);
    const { ano } = hoje();
    return {
      anos: repositorio.anosSalvosEntre(ano - ANOS_GUARDADOS.antesDeHoje, ano + ANOS_GUARDADOS.depoisDeHoje).flatMap(lerAno),
      planejamento: repositorioDoPlanejamento.obter(),
    };
  }

  /** Ano ilegível fica de fora: a ação também não consegue mexer nele. */
  function lerAno(ano) {
    try {
      return [{ ano, meses: repositorio.obterAno(ano) }];
    } catch (erro) {
      if (!(erro instanceof ErroAnoCorrompido)) throw erro;
      return [];
    }
  }

  function oferecer(ponto, texto) {
    esconderOferta = aviso.mostrar(texto, { rotulo: local.t('desfazer.botao'), aoTocar: () => voltarPara(ponto) });
  }

  function voltarPara({ anos, planejamento }) {
    for (const { ano, meses } of anos) if (repositorio.obterAno(ano) !== meses) repositorio.salvarAno(ano, meses);
    if (repositorioDoPlanejamento.obter() !== planejamento) repositorioDoPlanejamento.salvar(planejamento);
    aoDesfazer();
    aviso.mostrar(local.t('desfazer.feito'));
  }

  function retirar() {
    esconderOferta();
    esconderOferta = () => {};
  }

  return { marcar, oferecer, retirar };
}
