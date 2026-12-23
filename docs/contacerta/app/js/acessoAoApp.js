import { MOTIVO } from './dominio/licenca.js';

/**
 * Quem pode usar o app: quem assina ou está nos dias de teste. O teste é só de quem nunca teve licença neste aparelho, e
 * abre sem esperar a internet.
 * @param {{ licenciamento: ReturnType<typeof import('./licenciamento.js').criarLicenciamento>,
 *           testeGratis: ReturnType<typeof import('./testeGratis.js').criarTesteGratis> }} dependencias
 */
export function criarAcessoAoApp({ licenciamento, testeGratis }) {
  /** @returns {Promise<{ ok: true, diasDeTeste?: number } | { ok: false, motivo: string, semConexao?: true }>} */
  async function conferir() {
    if (licenciamento.temLicencaGuardada()) return licenciamento.verificar();
    const diasDeTeste = testeGratis.comecarOuContinuar();
    if (diasDeTeste > 0) return { ok: true, diasDeTeste };
    const resultado = await licenciamento.verificar();
    return resultado.ok ? resultado : { ...resultado, motivo: MOTIVO.TESTE_ENCERRADO };
  }

  return { conferir };
}
