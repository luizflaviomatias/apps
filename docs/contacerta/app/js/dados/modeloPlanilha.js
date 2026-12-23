// Categorias iniciais da planilha "Controle Financeiro Simples - Modelo Didático", em cada idioma.
// Os valores começam zerados: cada pessoa preenche os seus no aparelho.
import { CATEGORIA } from '../dominio/categorias.js';
import { MESES_NO_ANO, MODO, TIPO, criarLancamento, limitarDiaAoMes } from '../dominio/orcamento.js';
import { IDIOMA } from './preferencias.js';

/** No Brasil o salário cai até o 5º dia útil e o adiantamento, por volta do dia 20. */
const DIA_DO_SALARIO = 5;
const DIA_DO_ADIANTAMENTO = 20;
/** Os gastos de cada metade do mês começam com um dia de folga depois do dinheiro entrar. */
const DIA_DOS_GASTOS_DA_PRIMEIRA = 10;
const DIA_DOS_GASTOS_DA_SEGUNDA = 25;
const VALOR_INICIAL_CENTAVOS = 0;

/**
 * Categoria de cada gasto inicial, na mesma ordem das listas de nomes. Ficam sem categoria:
 * a fatura do cartão (é mercado, lazer e compras pagos depois, não uma dívida) e "Outros gastos".
 */
const CATEGORIAS_DA_PRIMEIRA_QUINZENA = [
  CATEGORIA.CASA, CATEGORIA.SAUDE, CATEGORIA.DIVIDAS, CATEGORIA.TRANSPORTE,
  CATEGORIA.CASA, CATEGORIA.MERCADO, CATEGORIA.CASA, CATEGORIA.CASA,
  undefined, CATEGORIA.SAUDE, CATEGORIA.LAZER,
];
const CATEGORIAS_DA_SEGUNDA_QUINZENA = [
  CATEGORIA.MERCADO, CATEGORIA.TRANSPORTE, CATEGORIA.LAZER, CATEGORIA.SAUDE,
  CATEGORIA.COMER_FORA, CATEGORIA.MERCADO, CATEGORIA.COMPRAS_PESSOAIS, CATEGORIA.COMPRAS_PESSOAIS,
  CATEGORIA.CASA, undefined,
];

const NOMES_POR_IDIOMA = {
  [IDIOMA.PORTUGUES]: {
    salario: 'Salário (5º dia útil)',
    adiantamento: 'Adiantamento (dia 20)',
    salarioMensal: 'Salário (5º dia útil)',
    reserva: 'Reserva de Emergência',
    gastosDaPrimeiraQuinzena: [
      'Moradia / Condomínio / Aluguel', 'Seguro de Vida & Proteção', 'Financiamento / Parcela', 'Carro',
      'Internet Banda Larga', 'Supermercado Mensal', 'Água & Saneamento', 'Telefonia / Celular',
      'Cartão de Crédito', 'Plano de Saúde', 'Assinaturas & Streaming',
    ],
    gastosDaSegundaQuinzena: [
      'Feira & Hortifruti', 'Transporte / Combustível', 'Mensalidade Academia', 'Farmácia & Saúde',
      'Lazer & Restaurantes', 'Padaria & Confeitaria', 'Cuidados Pessoais', 'Vestuário & Calçados',
      'Manutenção Residencial', 'Outros Gastos',
    ],
  },
  [IDIOMA.ESPANHOL]: {
    salario: 'Nómina (día 5)',
    adiantamento: 'Anticipo (día 20)',
    salarioMensal: 'Nómina (día 5)',
    reserva: 'Fondo de emergencia',
    gastosDaPrimeiraQuinzena: [
      'Vivienda / Comunidad / Alquiler', 'Seguro de vida', 'Préstamo / Cuota', 'Coche',
      'Internet de fibra', 'Supermercado mensual', 'Agua y saneamiento', 'Teléfono / Móvil',
      'Tarjeta de crédito', 'Seguro médico', 'Suscripciones y streaming',
    ],
    gastosDaSegundaQuinzena: [
      'Fruta y verdura', 'Transporte / Combustible', 'Cuota del gimnasio', 'Farmacia y salud',
      'Ocio y restaurantes', 'Panadería y pastelería', 'Cuidado personal', 'Ropa y calzado',
      'Mantenimiento del hogar', 'Otros gastos',
    ],
  },
  [IDIOMA.INGLES]: {
    salario: 'Paycheck (day 5)',
    adiantamento: 'Advance (day 20)',
    salarioMensal: 'Paycheck (day 5)',
    reserva: 'Emergency fund',
    gastosDaPrimeiraQuinzena: [
      'Housing / HOA / Rent', 'Life insurance', 'Loan / Installment', 'Car',
      'Home internet', 'Monthly groceries', 'Water & sewer', 'Phone / Mobile',
      'Credit card', 'Health insurance', 'Subscriptions & streaming',
    ],
    gastosDaSegundaQuinzena: [
      'Fruits & vegetables', 'Transportation / Gas', 'Gym membership', 'Pharmacy & health',
      'Leisure & dining out', 'Bakery', 'Personal care', 'Clothing & shoes',
      'Home maintenance', 'Other expenses',
    ],
  },
};

/**
 * Ano novo com as categorias da planilha no idioma escolhido. No modo quinzenal há o salário no dia 5
 * (até o 5º dia útil) e o adiantamento no dia 20; no mensal, um único salário no dia 5.
 * A reserva de emergência vem logo depois do salário ("pague-se primeiro"): guardar assim que o dinheiro entra.
 * Os gastos são os mesmos nos dois modos.
 * @param {() => string} gerarId
 */
export function criarAnoConformePlanilha(ano, gerarId, { idioma = IDIOMA.PORTUGUES, modo = MODO.QUINZENAL } = {}) {
  const grupos = gruposDaPlanilha(NOMES_POR_IDIOMA[idioma], modo);
  return Array.from({ length: MESES_NO_ANO }, (_, mes) => criarMesConformePlanilha(grupos, ano, mes, gerarId));
}

/** Contas que quase todo mundo tem, pela posição em `gastosDaPrimeiraQuinzena`: moradia, internet, mercado, água, celular, cartão, plano de saúde. */
const CONTAS_DO_PRIMEIRO_USO = [0, 4, 5, 6, 7, 8, 9];

/** As linhas do modelo que a pessoa pode preencher já na primeira abertura, pelo nome que elas têm nos meses. */
export function linhasDoPrimeiroUso({ idioma, modo }) {
  const nomes = NOMES_POR_IDIOMA[idioma];
  return {
    recebimentos: modo === MODO.MENSAL ? [nomes.salarioMensal] : [nomes.salario, nomes.adiantamento],
    gastos: CONTAS_DO_PRIMEIRO_USO.map((posicao) => nomes.gastosDaPrimeiraQuinzena[posicao]),
  };
}

/** A linha da reserva que o modelo traz e a pessoa nunca preencheu: dá lugar ao lançamento da reserva do planejamento. */
export function ehLinhaVaziaDaReserva({ descricao, valorCentavos, pago, plano }) {
  const nomesDaReserva = Object.values(NOMES_POR_IDIOMA).map(({ reserva }) => reserva);
  return plano === undefined && !pago && valorCentavos === 0 && nomesDaReserva.includes(descricao);
}

function gruposDaPlanilha(nomes, modo) {
  const salario = modo === MODO.MENSAL ? nomes.salarioMensal : nomes.salario;
  return [
    {
      dia: DIA_DO_SALARIO,
      recebimentos: [salario],
      gastos: [{ descricao: nomes.reserva, categoria: CATEGORIA.RESERVA }],
    },
    { dia: DIA_DOS_GASTOS_DA_PRIMEIRA, recebimentos: [], gastos: gastosComCategoria(nomes.gastosDaPrimeiraQuinzena, CATEGORIAS_DA_PRIMEIRA_QUINZENA) },
    { dia: DIA_DO_ADIANTAMENTO, recebimentos: modo === MODO.MENSAL ? [] : [nomes.adiantamento], gastos: [] },
    { dia: DIA_DOS_GASTOS_DA_SEGUNDA, recebimentos: [], gastos: gastosComCategoria(nomes.gastosDaSegundaQuinzena, CATEGORIAS_DA_SEGUNDA_QUINZENA) },
  ];
}

function gastosComCategoria(nomes, categorias) {
  return nomes.map((descricao, indice) => ({ descricao, categoria: categorias[indice] }));
}

function criarMesConformePlanilha(grupos, ano, mes, gerarId) {
  return grupos.flatMap((grupo) => {
    const dia = limitarDiaAoMes(grupo.dia, ano, mes);
    const criar = (tipo, dados) => criarLancamento({ id: gerarId(), tipo, valorCentavos: VALOR_INICIAL_CENTAVOS, dia, ...dados });
    return [
      ...grupo.recebimentos.map((descricao) => criar(TIPO.RECEITA, { descricao })),
      ...grupo.gastos.map((gasto) => criar(TIPO.DESPESA, gasto)),
    ];
  });
}
