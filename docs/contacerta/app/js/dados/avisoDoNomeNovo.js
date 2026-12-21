// Aviso de uma vez só: "O ContaCerta agora se chama LivreSim". Só para quem já usava o app antes da 3.17.0.

const CHAVE = 'contacerta:avisoDoNomeNovo';
const VISTO = 'visto';
/** Quem começa já no LivreSim não conheceu o nome antigo: o aviso fica marcado como desnecessário. */
const DESNECESSARIO = 'desnecessario';

/**
 * @param {{ armazenamento: Pick<Storage, 'getItem' | 'setItem'>, jaUsavaOApp: boolean }} dependencias
 * `jaUsavaOApp`: havia dados salvos antes desta abertura (preferências ou lançamentos).
 */
export function criarAvisoDoNomeNovo({ armazenamento, jaUsavaOApp }) {
  if (!jaUsavaOApp && armazenamento.getItem(CHAVE) === null) armazenamento.setItem(CHAVE, DESNECESSARIO);

  return {
    precisaMostrar: () => armazenamento.getItem(CHAVE) === null,
    marcarComoVisto: () => armazenamento.setItem(CHAVE, VISTO),
  };
}
