// Ramo da loja pelo CNAE (Classificação Nacional de Atividades Econômicas, IBGE): diz em que categoria de fábrica
// o gasto entra e, se ela não estiver no cadastro, com que nome e grupo criar uma. O nome de cada ramo vem do
// idioma (ramo.<id>).
import { CATEGORIA, GRUPO } from './categorias.js';

export const RAMO = Object.freeze({
  MERCADO: 'mercado',
  FARMACIA: 'farmacia',
  SAUDE: 'saude',
  COMBUSTIVEL: 'combustivel',
  CARRO: 'carro',
  TRANSPORTE: 'transporte',
  EDUCACAO: 'educacao',
  LIVRARIA: 'livraria',
  COMER_FORA: 'comerFora',
  LAZER: 'lazer',
  ACADEMIA: 'academia',
  VIAGEM: 'viagem',
  ROUPAS: 'roupas',
  BELEZA: 'beleza',
  PET: 'pet',
  CASA: 'casa',
  ELETRONICOS: 'eletronicos',
  COMPRAS: 'compras',
});

/** Pet não tem categoria de fábrica: é o caso típico de categoria criada pela leitura do cupom. */
const DESTINO_DO_RAMO = Object.freeze({
  [RAMO.MERCADO]: { categoriaDeFabrica: CATEGORIA.MERCADO, grupo: GRUPO.BASICO },
  [RAMO.FARMACIA]: { categoriaDeFabrica: CATEGORIA.SAUDE, grupo: GRUPO.BASICO },
  [RAMO.SAUDE]: { categoriaDeFabrica: CATEGORIA.SAUDE, grupo: GRUPO.BASICO },
  [RAMO.COMBUSTIVEL]: { categoriaDeFabrica: CATEGORIA.TRANSPORTE, grupo: GRUPO.BASICO },
  [RAMO.CARRO]: { categoriaDeFabrica: CATEGORIA.TRANSPORTE, grupo: GRUPO.BASICO },
  [RAMO.TRANSPORTE]: { categoriaDeFabrica: CATEGORIA.TRANSPORTE, grupo: GRUPO.BASICO },
  [RAMO.EDUCACAO]: { categoriaDeFabrica: CATEGORIA.EDUCACAO, grupo: GRUPO.BASICO },
  [RAMO.LIVRARIA]: { categoriaDeFabrica: CATEGORIA.EDUCACAO, grupo: GRUPO.BASICO },
  [RAMO.CASA]: { categoriaDeFabrica: CATEGORIA.CASA, grupo: GRUPO.BASICO },
  [RAMO.COMER_FORA]: { categoriaDeFabrica: CATEGORIA.COMER_FORA, grupo: GRUPO.DIA_A_DIA },
  [RAMO.LAZER]: { categoriaDeFabrica: CATEGORIA.LAZER, grupo: GRUPO.DIA_A_DIA },
  [RAMO.ACADEMIA]: { categoriaDeFabrica: CATEGORIA.LAZER, grupo: GRUPO.DIA_A_DIA },
  [RAMO.VIAGEM]: { categoriaDeFabrica: CATEGORIA.LAZER, grupo: GRUPO.DIA_A_DIA },
  [RAMO.ROUPAS]: { categoriaDeFabrica: CATEGORIA.COMPRAS_PESSOAIS, grupo: GRUPO.DIA_A_DIA },
  [RAMO.BELEZA]: { categoriaDeFabrica: CATEGORIA.COMPRAS_PESSOAIS, grupo: GRUPO.DIA_A_DIA },
  [RAMO.ELETRONICOS]: { categoriaDeFabrica: CATEGORIA.COMPRAS_PESSOAIS, grupo: GRUPO.DIA_A_DIA },
  [RAMO.COMPRAS]: { categoriaDeFabrica: CATEGORIA.COMPRAS_PESSOAIS, grupo: GRUPO.DIA_A_DIA },
  [RAMO.PET]: { grupo: GRUPO.DIA_A_DIA },
});

/** Início do código CNAE (classe ou subclasse) → ramo. Vale o início mais longo que combinar. */
const RAMO_POR_INICIO_DO_CNAE = Object.freeze([
  ['4711', RAMO.MERCADO], ['4712', RAMO.MERCADO], ['4721', RAMO.MERCADO], ['4722', RAMO.MERCADO],
  ['4723', RAMO.MERCADO], ['4724', RAMO.MERCADO], ['4729', RAMO.MERCADO],
  ['4771', RAMO.FARMACIA], ['4773', RAMO.SAUDE], ['4774', RAMO.SAUDE], ['86', RAMO.SAUDE],
  ['4731', RAMO.COMBUSTIVEL], ['4732', RAMO.CARRO], ['4520', RAMO.CARRO], ['4530', RAMO.CARRO], ['5223', RAMO.CARRO],
  ['4921', RAMO.TRANSPORTE], ['4922', RAMO.TRANSPORTE], ['4923', RAMO.TRANSPORTE],
  ['85', RAMO.EDUCACAO], ['4761', RAMO.LIVRARIA],
  ['5611', RAMO.COMER_FORA], ['5612', RAMO.COMER_FORA], ['5620', RAMO.COMER_FORA],
  ['5911', RAMO.LAZER], ['5914', RAMO.LAZER], ['9001', RAMO.LAZER], ['9321', RAMO.LAZER], ['9329', RAMO.LAZER],
  ['9313', RAMO.ACADEMIA], ['5510', RAMO.VIAGEM], ['5590', RAMO.VIAGEM], ['7911', RAMO.VIAGEM],
  ['4781', RAMO.ROUPAS], ['4782', RAMO.ROUPAS], ['4772', RAMO.BELEZA], ['9602', RAMO.BELEZA],
  ['47890', RAMO.COMPRAS], ['4789004', RAMO.PET], ['7500', RAMO.PET], ['9609208', RAMO.PET],
  ['4741', RAMO.CASA], ['4742', RAMO.CASA], ['4743', RAMO.CASA], ['4744', RAMO.CASA], ['4753', RAMO.CASA],
  ['4754', RAMO.CASA], ['4755', RAMO.CASA], ['4759', RAMO.CASA], ['3514', RAMO.CASA], ['3600', RAMO.CASA],
  ['6110', RAMO.CASA], ['6120', RAMO.CASA], ['6190', RAMO.CASA],
  ['4751', RAMO.ELETRONICOS], ['4752', RAMO.ELETRONICOS],
  ['4713', RAMO.COMPRAS], ['4763', RAMO.COMPRAS], ['4783', RAMO.COMPRAS],
].sort(([inicioA], [inicioB]) => inicioB.length - inicioA.length));

/**
 * "4711-3/02", "4711302" ou 4711302 → { id: 'mercado', categoriaDeFabrica: 'mercado', grupo: 'basico' }.
 * CNAE fora da tabela (ou ausente): `undefined` — o gasto fica sem categoria e a pessoa escolhe.
 */
export function ramoDoCnae(cnae) {
  const codigo = String(cnae ?? '').replace(/\D/g, '');
  if (codigo === '') return undefined;
  const achado = RAMO_POR_INICIO_DO_CNAE.find(([inicio]) => codigo.startsWith(inicio));
  return achado ? Object.freeze({ id: achado[1], ...DESTINO_DO_RAMO[achado[1]] }) : undefined;
}
