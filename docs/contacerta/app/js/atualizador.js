import { ACAO_DE_ATUALIZACAO, decidirAtualizacao, validarAnuncio } from './dominio/atualizacao.js';

const INTERVALO_ENTRE_VERIFICACOES_EM_MS = 60 * 60 * 1000;

/**
 * Na abertura do app instalado e quando a pessoa volta a ele: confirma que esta versão abriu bem, consulta o anúncio de versão
 * nova no site e, conforme o caso, baixa o pacote novo (que entra em uso na próxima abertura)
 * ou avisa que é preciso instalar um APK mais novo.
 *
 * @param {{ plataforma: ReturnType<typeof import('./plataforma/atualizacaoNativa.js').criarAtualizacaoNativa>,
 *           buscarAnuncio: () => Promise<unknown>, versaoEmUso: string, agora?: () => number,
 *           aoPacotePronto: (pronto: { versao: string, usarAgora: () => Promise<void> }) => void,
 *           aoApkDisponivel: (disponivel: { versao: string, endereco: string }) => void }} dependencias
 */
export function criarAtualizador({ plataforma, buscarAnuncio, versaoEmUso, agora = Date.now, aoPacotePronto, aoApkDisponivel }) {
  let emAndamento;
  let ultimaVerificacao;

  async function verificar() {
    await plataforma.confirmarQueAbriu();
    const decisao = decidirAtualizacao({
      versaoEmUso,
      versaoDoApk: await plataforma.versaoDoApk(),
      anuncio: validarAnuncio(await buscarAnuncio()),
    });
    if (decisao.acao === ACAO_DE_ATUALIZACAO.INSTALAR_APK) aoApkDisponivel(decisao);
    if (decisao.acao === ACAO_DE_ATUALIZACAO.BAIXAR_PACOTE) await prepararPacote(decisao);
    ultimaVerificacao = agora();
  }

  /** Uma verificação por vez. */
  function verificarUmaVez() {
    emAndamento ??= verificar().finally(() => { emAndamento = undefined; });
    return emAndamento;
  }

  /** Ao voltar ao app: quem o deixa aberto por dias também recebe a versão nova. O que falhou é tentado de novo na volta seguinte. */
  async function verificarAoVoltar() {
    const verificouHaPouco = ultimaVerificacao !== undefined && agora() - ultimaVerificacao < INTERVALO_ENTRE_VERIFICACOES_EM_MS;
    if (!verificouHaPouco) await verificarUmaVez();
  }

  async function prepararPacote({ versao, endereco, sha256 }) {
    const id = await plataforma.pacoteJaBaixado(versao) ?? await plataforma.baixar({ endereco, versao, sha256 });
    await plataforma.usarNaProximaAbertura(id);
    aoPacotePronto({ versao, usarAgora: () => plataforma.usarAgora(id) });
  }

  return { verificar: verificarUmaVez, verificarAoVoltar };
}

/** Busca o anúncio sem cache, para não ficar preso numa versão antiga do arquivo. */
export function criarBuscaDeAnuncio(endereco) {
  return async () => {
    const resposta = await fetch(endereco, { cache: 'no-store' });
    if (!resposta.ok) throw new Error(`Anúncio de atualização indisponível (HTTP ${resposta.status})`);
    return resposta.json();
  };
}
