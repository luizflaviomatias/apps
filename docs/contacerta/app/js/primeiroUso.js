import { TIPO, criarLancamento, deslocarMes } from './dominio/orcamento.js';

/** As respostas valem para um ano, contando o mês de hoje: o mesmo alcance de uma conta fixa. */
const MESES_PREENCHIDOS = 12;

/**
 * Põe nos meses o que a pessoa respondeu no primeiro uso: cada linha do modelo com esse nome recebe o valor e passa a
 * ser conta fixa. No mês de hoje, a conta de um dia que já passou entra como paga (a tela avisa isso): sem isso, o app
 * começaria cobrando contas atrasadas de quem acabou de chegar.
 * @param {Record<string, number>} valores centavos por descrição da linha; o que ficou em branco não vem
 * @param {{ repositorio: object, hoje: { ano: number, mes: number, dia: number }, gerarId: () => string }} dependencias
 */
export function preencherPrimeirosMeses(valores, { repositorio, hoje, gerarId }) {
  const recorrencias = new Map(Object.keys(valores).map((descricao) => [descricao, gerarId()]));
  if (recorrencias.size === 0) return;
  for (let distancia = 0; distancia < MESES_PREENCHIDOS; distancia += 1) {
    const { ano, mes } = deslocarMes(hoje, distancia);
    const jaVenceu = ({ tipo, dia }) => distancia === 0 && tipo === TIPO.DESPESA && dia < hoje.dia;
    repositorio.salvarMes(ano, mes, repositorio.obterMes(ano, mes).map((linha) => (
      recorrencias.has(linha.descricao) && linha.valorCentavos === 0
        ? criarLancamento({
          ...linha, valorCentavos: valores[linha.descricao], recorrencia: recorrencias.get(linha.descricao), pago: jaVenceu(linha),
        }) : linha)));
  }
}
