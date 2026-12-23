import { categoriasEmUso } from './dominio/categorias.js';
import { escolherCategoriaDaLoja } from './dominio/categoriaDaLoja.js';
import {
  descricaoDoGasto, destinoDoGasto, gastoDoMesmoCupom, juntarLeituras,
} from './dominio/leituraDoCupom.js';
import { TIPO, adicionarLancamento, criarLancamento } from './dominio/orcamento.js';
import { ErroQrNaoEhCupom, lerQrDoCupom } from './dominio/qrDoCupom.js';
import { ramoDoCnae } from './dominio/ramoDaLoja.js';
import { lerTextoDoCupom } from './dominio/textoDoCupom.js';
import { ErroLeitorSendoPreparado } from './plataforma/leitorDeCupom.js';
import { nomeDaCategoria } from './ui/nomesDasCategorias.js';

/**
 * Lançar um gasto lendo o cupom fiscal: a pessoa escaneia o QR Code ou fotografa o cupom; o app descobre a loja
 * (pelo CNPJ da chave de acesso), o valor (QR, SEFAZ ou texto da foto), o dia e a categoria (pelo ramo da loja),
 * mostra tudo para conferir e só então salva no mês da compra. A categoria nova sugerida pelo ramo só é criada
 * ao salvar. Cada loja lida fica guardada (nome, ramo e categoria), para a próxima leitura sair sem internet.
 * Consultas que falham (sem internet, serviço fora) não impedem o lançamento: a pessoa completa na conferência.
 * @param {{ leitor: object, dialogoOrigem: object, dialogoConferir: object, consultarCnpj: Function,
 *           consultarSefaz: Function, repositorio: object, repositorioLojas: object,
 *           incluirCategoria: (dados: { nome: string, grupo: string }) => string, hoje: Function, mesAberto: Function,
 *           gerarId: Function, local: object, confirmacao: object, aviso: object, aoSalvar: Function }} dependencias
 */
export function criarAcoesDoCupom({
  leitor, dialogoOrigem, dialogoConferir, consultarCnpj, consultarSefaz, repositorio, repositorioLojas,
  incluirCategoria, hoje, mesAberto, gerarId, local, confirmacao, aviso, aoSalvar,
}) {
  async function lerCupom() {
    const capturado = await capturar();
    if (!capturado) return;
    const leitura = await interpretar(capturado);
    if (!leitura) {
      aviso.mostrar(local.t('cupom.naoReconhecido'));
      return;
    }
    const loja = await identificarLoja(leitura);
    const destino = destinoDoGasto(leitura, { hoje: hoje(), mesAberto: mesAberto() });
    if (!(await podeLancar(leitura, destino))) return;
    const conferido = await dialogoConferir.abrir({
      descricao: descricaoDoGasto({ nome: loja.nome, cnpj: leitura.cnpj }),
      valorCentavos: leitura.valorCentavos,
      ...destino,
      escolha: categoriaSugerida(loja),
      observacoes: observacoes(leitura, destino),
      foraDoMesAberto: !ehOMesAberto(destino),
    });
    if (!conferido) return;
    salvar({ leitura, loja, destino, conferido });
  }

  async function capturar() {
    const origem = await dialogoOrigem.perguntar({ podeEscanear: leitor.podeEscanear });
    if (!origem) return undefined;
    try {
      return await leitor[origem]();
    } catch (erro) {
      const preparando = erro instanceof ErroLeitorSendoPreparado;
      if (!preparando) console.warn('A leitura do cupom falhou.', erro);
      aviso.mostrar(local.t(preparando ? 'cupom.leitorSendoPreparado' : 'cupom.leituraFalhou'));
      return undefined;
    }
  }

  /** O QR manda; a SEFAZ completa o valor quando o QR não traz; o texto da foto completa o resto. */
  async function interpretar({ qr, texto }) {
    const doQr = lerQrOuNada(qr);
    const doTexto = texto ? lerTextoDoCupom(texto) : undefined;
    if (!doQr && !temDadosDoCupom(doTexto)) return undefined;
    const precisaDaSefaz = doQr?.valorCentavos === undefined && doQr?.enderecoDeConsulta;
    const daSefaz = precisaDaSefaz ? await consultarSemTravar(() => consultarSefaz(doQr.enderecoDeConsulta), 'SEFAZ') : undefined;
    return juntarLeituras(doQr, daSefaz, doTexto);
  }

  function lerQrOuNada(qr) {
    if (!qr) return undefined;
    try {
      return lerQrDoCupom(qr);
    } catch (erro) {
      if (erro instanceof ErroQrNaoEhCupom) return undefined;
      throw erro;
    }
  }

  const temDadosDoCupom = (lido) => Boolean(lido && (lido.valorCentavos !== undefined || lido.cnpj || lido.chave));

  async function consultarSemTravar(consulta, fonte) {
    try {
      return await consulta();
    } catch (erro) {
      console.warn(`Consulta à ${fonte} falhou; segue com o que o cupom trouxe.`, erro);
      return undefined;
    }
  }

  /** O que a pessoa deixou da última vez vale mais que o cadastro da Receita; o cadastro, mais que o cupom. */
  async function identificarLoja({ cnpj, nome: nomeNoCupom }) {
    const lembrada = cnpj ? repositorioLojas.obter(cnpj) : undefined;
    if (lembrada?.nome) return lembrada;
    const cadastrada = cnpj ? await consultarSemTravar(() => consultarCnpj(cnpj), 'BrasilAPI') : undefined;
    return { ...lembrada, nome: cadastrada?.nome ?? nomeNoCupom, cnae: cadastrada?.cnae ?? lembrada?.cnae };
  }

  function categoriaSugerida(loja) {
    const ramo = ramoDoCnae(loja.cnae);
    return escolherCategoriaDaLoja({
      categoriaLembrada: loja.categoria,
      ramo,
      nomeDoRamo: ramo && local.t(`ramo.${ramo.id}`),
      categorias: categoriasEmUso(),
      nomeDaCategoria: (id) => nomeDaCategoria(local, id),
    });
  }

  /** Mesmo cupom lançado antes no mês da compra: pergunta antes de lançar de novo. */
  async function podeLancar({ chave }, destino) {
    const anterior = gastoDoMesmoCupom(repositorio.obterMes(destino.ano, destino.mes), chave?.chave);
    if (!anterior) return true;
    return confirmacao.perguntar({
      texto: local.t('cupom.jaLancado', { descricao: anterior.descricao, dia: anterior.dia }),
      rotuloDeConfirmar: local.t('cupom.lancarDeNovo'),
    });
  }

  function observacoes({ valorCentavos }, { diaEstimado }) {
    return [
      ...(valorCentavos === undefined ? [local.t('cupom.semValor')] : []),
      ...(diaEstimado ? [local.t('cupom.diaEstimado')] : []),
    ];
  }

  function ehOMesAberto({ ano, mes }) {
    const aberto = mesAberto();
    return aberto.ano === ano && aberto.mes === mes;
  }

  function salvar({ leitura, loja, destino, conferido }) {
    const { escolha } = conferido;
    const categoria = escolha.nova ? incluirCategoria(escolha.nova) : escolha.categoria;
    const gasto = criarLancamento({
      id: gerarId(),
      descricao: conferido.descricao,
      tipo: TIPO.DESPESA,
      valorCentavos: conferido.valorCentavos,
      dia: conferido.dia,
      pago: conferido.pago,
      categoria,
      fonte: conferido.fonte,
      chaveDoCupom: leitura.chave?.chave,
    });
    repositorio.salvarMes(destino.ano, destino.mes, adicionarLancamento(repositorio.obterMes(destino.ano, destino.mes), gasto));
    if (leitura.cnpj) repositorioLojas.lembrar(leitura.cnpj, { nome: conferido.descricao, cnae: loja.cnae, categoria });
    aviso.mostrar(ehOMesAberto(destino) ? local.t('cupom.lancado') : local.t('cupom.lancadoEm', { mes: local.mesEAno(destino) }));
    aoSalvar();
  }

  return { lerCupom };
}
