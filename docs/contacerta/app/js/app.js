// Ponto de composição: cria as dependências, liga telas, ações e preferências, e guarda o estado da tela.
import { criarAcoesDasCategorias } from './acoesDasCategorias.js';
import { criarAcoesDasFontes } from './acoesDasFontes.js';
import { criarAcoesDasTarefas } from './acoesDasTarefas.js';
import { criarAcoesDoCupom } from './acoesDoCupom.js';
import { criarAcessoAoApp } from './acessoAoApp.js';
import { criarAcoesDoMes } from './acoesDoMes.js';
import { criarAcoesDoPlanejamento } from './acoesDoPlanejamento.js';
import { criarAgendadorDeAvisos, criarAgendadorSemNotificacoes } from './agendadorDeAvisos.js';
import {
  CHAVE_PUBLICA_DA_LICENCA, DOCUMENTOS_LEGAIS, ENDERECO_DA_CONSULTA_DE_CNPJ, ENDERECO_DA_COTACAO_AO_VIVO, ENDERECO_DA_COTACAO_DO_DOLAR, ENDERECO_DO_ANUNCIO_DE_ATUALIZACAO, ENDERECO_DO_EMISSOR_DE_LICENCAS, LINK_DE_ASSINATURA,
  criarRelogio, gerarId, obterArmazenamentoDoAparelho, registrarFuncionamentoOffline,
} from './ambiente.js';
import { criarAtualizador, criarBuscaDeAnuncio } from './atualizador.js';
import { criarBackupDoApp, observarMudancasDoBackup } from './backupDoApp.js';
import { criarBotaoVoltar } from './botaoVoltar.js';
import { criarBloqueioDoApp } from './bloqueioDoApp.js';
import { criarAvisoDispensado } from './dados/avisoDispensado.js';
import { criarAvisoDoNomeNovo } from './dados/avisoDoNomeNovo.js';
import {
  TEMPO_LIMITE_DAS_CONSULTAS_MS, criarBuscasNoNavegador, criarConsultaDaSefaz, criarConsultaDeCnpj,
} from './dados/consultasDoCupom.js';
import { criarBuscaDaCotacao, criarBuscaNaAwesomeApi, criarCotacaoDoDolar } from './dados/cotacaoDoDolar.js';
import { criarAnoConformePlanilha, ehLinhaVaziaDaReserva, linhasDoPrimeiroUso } from './dados/modeloPlanilha.js';
import {
  AVISOS, GRUPO_DO_MES, HORARIOS_DOS_AVISOS, PRAZOS_DO_BLOQUEIO_EM_MINUTOS, criarPreferencias, existemPreferenciasSalvas,
} from './dados/preferencias.js';
import { criarRepositorioCategorias } from './dados/repositorioCategorias.js';
import { criarRepositorioFontes } from './dados/repositorioFontes.js';
import { criarRepositorioLojas } from './dados/repositorioLojas.js';
import { criarRepositorioOrcamento } from './dados/repositorioOrcamento.js';
import { criarRepositorioPlanejamento } from './dados/repositorioPlanejamento.js';
import { criarRepositorioTarefas } from './dados/repositorioTarefas.js';
import { ErroBackupRecusado } from './dominio/backup.js';
import { ehCategoriaConhecida, usarCategorias } from './dominio/categorias.js';
import { compararMeses } from './dominio/comparacaoDeMeses.js';
import {
  contasAtrasadasAteHoje, contasAtrasadasDeMesesAnteriores, resumirContasAPagar, vencimentosDoDia,
} from './dominio/contasAPagar.js';
import { resumirEvolucaoDosGastos } from './dominio/evolucaoDeGastos.js';
import { usarFontes } from './dominio/fontes.js';
import { resumirGastosPorCategoria } from './dominio/gastosPorCategoria.js';
import { corrigirPelaInflacao, inflacaoEntreAnos } from './dominio/inflacao.js';
import {
  MESES_NO_ANO, MODO, TIPO, deslocarMes, diasNoMes, dividirAnoEmPeriodos, lancamentosDoIntervalo, mesesSeguintes, periodoDoDia,
  periodosDoMes, resumirAno, retirarCategorias, totalizar,
} from './dominio/orcamento.js';
import {
  avaliarTetos, compararCom503020, compromissoDasParcelas, custoMensalDoBasico, planoDoObjetivo, resumirDividas,
  situacaoDaReserva, tetosEmAlerta,
} from './dominio/planejamento.js';
import { detalharPorFonte, totalizarPorFonte } from './dominio/saldoPorFonte.js';
import { SITUACAO_DA_TAREFA, organizarTarefas } from './dominio/tarefas.js';
import { aplicarTextosNaPagina, criarLocalizacao } from './i18n/localizacao.js';
import { enderecoDoPortal } from './dominio/licenca.js';
import { criarBuscaDeLicenca, criarLicenciamento } from './licenciamento.js';
import { criarDesfazer } from './desfazer.js';
import { criarNavegacao } from './navegacao.js';
import { criarArquivosDeBackup, obterPluginsDoBackup } from './plataforma/arquivosDeBackup.js';
import { criarAtualizacaoNativa, obterPluginDeAtualizacao } from './plataforma/atualizacaoNativa.js';
import { criarAvisoDeVersaoNativo, obterPluginDoAvisoDeVersao } from './plataforma/avisoDeVersaoNativo.js';
import { criarBloqueioNativo, obterPluginsDoBloqueio } from './plataforma/bloqueioNativo.js';
import {
  criarBuscasNativas, criarLeitorDeCupom, criarSeletorDeFoto, obterPluginsDoCupom,
} from './plataforma/leitorDeCupom.js';
import { criarBotaoVoltarNativo, obterPluginDoBotaoVoltar } from './plataforma/botaoVoltarNativo.js';
import { criarNotificacoesNativas, obterPluginDeNotificacoes } from './plataforma/notificacoesNativas.js';
import { criarPlanosNosMeses } from './planosNosMeses.js';
import { preencherPrimeirosMeses } from './primeiroUso.js';
import { criarTratamentoDeErros } from './tratamentoDeErros.js';
import { criarTesteGratis } from './testeGratis.js';
import { criarAviso } from './ui/aviso.js';
import { criarBarraInferior, esconderBarraComTeclado } from './ui/barraInferior.js';
import { criarBotaoDeValores } from './ui/botaoDeValores.js';
import { criarConviteDeAvisos } from './ui/conviteDeAvisos.js';
import { criarDialogoConfirmacao } from './ui/dialogoConfirmacao.js';
import { criarDialogoConferirCupom } from './ui/dialogoConferirCupom.js';
import { criarDialogoCopia } from './ui/dialogoCopia.js';
import { criarDialogoFonte } from './ui/dialogoFonte.js';
import { criarDialogoLancamento } from './ui/dialogoLancamento.js';
import { criarDialogoOrigemDoCupom } from './ui/dialogoOrigemDoCupom.js';
import { criarSeletorDeCategoria } from './ui/seletorDeCategoria.js';
import { criarFaixaDeAtualizacao } from './ui/faixaDeAtualizacao.js';
import { criarFaixaDeTetos } from './ui/faixaDeTetos.js';
import { criarFaixaDeVencimentos } from './ui/faixaDeVencimentos.js';
import { criarFaixaDoTeste } from './ui/faixaDoTeste.js';
import { criarFaixaDoDolar } from './ui/faixaDoDolar.js';
import { criarGradeDoMes } from './ui/gradeDoMes.js';
import { criarMenuLateral } from './ui/menuLateral.js';
import { descreverCadastro } from './ui/nomesDasCategorias.js';
import { criarPainelAnual } from './ui/painelAnual.js';
import { criarPainelComparacao } from './ui/painelComparacao.js';
import { criarPainelContasAPagar } from './ui/painelContasAPagar.js';
import { criarPainelEvolucao } from './ui/painelEvolucao.js';
import { criarPainelGraficoDeGastos } from './ui/painelGraficoDeGastos.js';
import { VISAO_DO_ANO, criarPainelPorFonte } from './ui/painelPorFonte.js';
import { criarPainelTarefas } from './ui/painelTarefas.js';
import { criarRastro } from './ui/rastro.js';
import { criarResumoDoMes } from './ui/resumoDoMes.js';
import { criarSeletorDeIdioma } from './ui/seletorDeIdioma.js';
import { criarSeletorDeMes } from './ui/seletorDeMes.js';
import { criarSeletorDeModo } from './ui/seletorDeModo.js';
import { criarTelaAssinatura } from './ui/telaAssinatura.js';
import { criarTelaBackup } from './ui/telaBackup.js';
import { criarTelaBoasVindas } from './ui/telaBoasVindas.js';
import { criarTelaCategorias } from './ui/telaCategorias.js';
import { criarTelaFontes } from './ui/telaFontes.js';
import { criarTelaDeBloqueio } from './ui/telaDeBloqueio.js';
import { AREA, criarTelaPlanejamento } from './ui/telaPlanejamento.js';
import { criarTelaPlanos } from './ui/telaPlanos.js';
import { VERSAO_DO_APP } from './versao.js';

const elemento = (id) => document.getElementById(id);

// ── Dados e preferências ────────────────────────────────────────────────────
const relogio = criarRelogio();
const hojeNaAbertura = relogio.hoje();
const armazenamentoDoAparelho = obterArmazenamentoDoAparelho();
/** Só no app instalado: o arquivo de backup que o Backup do Google leva para a conta da pessoa. */
const pluginsDoBackup = obterPluginsDoBackup();
const arquivosDeBackup = pluginsDoBackup && criarArquivosDeBackup(pluginsDoBackup);
const backupDoApp = arquivosDeBackup && criarBackupDoApp({
  armazenamento: armazenamentoDoAparelho, arquivos: arquivosDeBackup, versaoDoApp: VERSAO_DO_APP,
});
/** Toda mudança que entra no backup agenda a gravação do arquivo. */
const armazenamento = backupDoApp
  ? observarMudancasDoBackup(armazenamentoDoAparelho, backupDoApp.agendarGravacao)
  : armazenamentoDoAparelho;
/** O cadastro de categorias vem antes de tudo: lançamentos, tetos e relatórios leem as categorias dele. */
const repositorioDeCategorias = criarRepositorioCategorias({ armazenamento });
usarCategorias(repositorioDeCategorias.obter());
/** As fontes de recebimento também: os saldos por fonte leem delas. */
const repositorioDeFontes = criarRepositorioFontes({ armazenamento });
usarFontes(repositorioDeFontes.obter());
const repositorio = criarRepositorioOrcamento({
  armazenamento,
  criarAnoInicial: (ano) => criarAnoConformePlanilha(ano, gerarId, modeloDoAnoNovo())
    .map((lancamentos) => retirarCategorias(lancamentos, (categoria) => !ehCategoriaConhecida(categoria))),
});
const repositorioDeTarefas = criarRepositorioTarefas({ armazenamento });
const repositorioDoPlanejamento = criarRepositorioPlanejamento({ armazenamento });
const cotacaoDoDolar = criarCotacaoDoDolar({
  armazenamento,
  fontes: [criarBuscaNaAwesomeApi(ENDERECO_DA_COTACAO_AO_VIVO), criarBuscaDaCotacao(ENDERECO_DA_COTACAO_DO_DOLAR)],
});
const jaTinhaLancamentos = repositorio.existeAnoSalvo(hojeNaAbertura.ano) || repositorio.existeAnoSalvo(hojeNaAbertura.ano - 1);
const jaTinhaPreferencias = existemPreferenciasSalvas(armazenamento);
const preferencias = criarPreferencias({
  armazenamento,
  idiomasDoAparelho: navigator.languages ?? [navigator.language],
  jaUsavaOApp: jaTinhaLancamentos,
});
const avisoDoNomeNovo = criarAvisoDoNomeNovo({ armazenamento, jaUsavaOApp: jaTinhaLancamentos || jaTinhaPreferencias });
const local = criarLocalizacao(preferencias.obter());
const avisoDispensado = criarAvisoDispensado({ armazenamento });
const licenciamento = criarLicenciamento({
  armazenamento,
  chavePublica: CHAVE_PUBLICA_DA_LICENCA,
  linkDoStripe: LINK_DE_ASSINATURA,
  buscarLicenca: criarBuscaDeLicenca(ENDERECO_DO_EMISSOR_DE_LICENCAS),
});
const acesso = criarAcessoAoApp({ licenciamento, testeGratis: criarTesteGratis({ armazenamento }) });
const pluginDeNotificacoes = obterPluginDeNotificacoes();
const notificacoes = pluginDeNotificacoes && criarNotificacoesNativas(pluginDeNotificacoes);
const agendador = notificacoes
  ? criarAgendadorDeAvisos({ notificacoes, obterMesSalvo: repositorio.obterMesSalvo, agora: relogio.agora, preferencias, local })
  : criarAgendadorSemNotificacoes();
const pluginDoAvisoDeVersao = obterPluginDoAvisoDeVersao();
const avisoDeVersao = pluginDoAvisoDeVersao && criarAvisoDeVersaoNativo(pluginDoAvisoDeVersao, {
  endereco: ENDERECO_DO_ANUNCIO_DE_ATUALIZACAO, versaoEmUso: VERSAO_DO_APP, local,
});

/** Na Evolução, até a pessoa escolher outro, o ano comparado é o imediatamente anterior ao que está na tela. */
const ANO_ANTERIOR = 'ano-anterior';
/** Até onde procurar, em volta de hoje, anos com lançamentos para oferecer na comparação. */
const ANOS_PROCURADOS = Object.freeze({ antesDeHoje: 15, depoisDeHoje: 5 });
/** Até quantos meses para trás procurar contas não pagas, para mostrá-las no mês de hoje. */
const MESES_DE_ATRASO_PROCURADOS = 3;
/** Meses usados para saber o custo do básico para viver e a renda de costume. */
const MESES_DE_HISTORICO = 6;
/** Até onde procurar, em volta de hoje, anos com gastos de uma categoria que vai ser excluída. */
const ANOS_COM_CATEGORIAS = Object.freeze({ antesDeHoje: 50, depoisDeHoje: 50 });
/** Meses à frente em que as parcelas já lançadas contam como compromisso. */
const MESES_DE_COMPROMISSO = 12;
const MOEDA_DO_IPCA = 'BRL';

/** Onde fica guardado se a lista de cada tipo de lançamento está aberta na tela do mês. */
const PREFERENCIA_DO_GRUPO = Object.freeze({ [TIPO.RECEITA]: 'recebimentosDoMes', [TIPO.DESPESA]: 'gastosDoMes' });

const estado = {
  /** Dias que faltam do teste grátis; sem valor para quem assina. */
  diasDeTeste: undefined,
  ano: hojeNaAbertura.ano,
  mes: hojeNaAbertura.mes,
  periodo: periodoDoDia(modoDeControle(), hojeNaAbertura.dia),
  anoDoPainel: hojeNaAbertura.ano,
  anoComparado: ANO_ANTERIOR,
  /** O relatório por fonte mostra o período aberto ou o ano dele. */
  porFonteNoAno: false,
  /** Lista mostrada na tela Tarefas; volta às abertas a cada abertura do app. */
  situacaoDasTarefas: SITUACAO_DA_TAREFA.ABERTAS,
  /** Data (ISO) do backup guardado no aparelho, lida ao abrir a tela Backup. */
  ultimoBackup: undefined,
};

// ── Componentes de interface ────────────────────────────────────────────────
const aviso = criarAviso(elemento('aviso'));
const confirmacao = criarDialogoConfirmacao(elemento('dialogo-confirmacao'), { local });
/** Uma lista de categorias só, usada pelo novo gasto e pela troca de categoria de um gasto que já existe. */
const seletorDeCategoria = criarSeletorDeCategoria(elemento('seletor-categoria'), { local });
const { proteger } = criarTratamentoDeErros({
  local, aviso, confirmacao, repositorio, aoRecuperarAno: () => { navegacao.renderizarTelaAtual(); reagendarAvisos(); },
});
const planosNosMeses = criarPlanosNosMeses({
  repositorio,
  repositorioDoPlanejamento,
  hoje: relogio.hoje,
  reserva: () => ({ metaDaReservaCentavos: situacaoAtualDaReserva().metaCentavos, nomeDaReserva: local.t('reserva.nomeDoLancamento') }),
  gerarId,
  ehLinhaVaziaDaReserva,
});
const acoesDasFontes = criarAcoesDasFontes({
  repositorio: repositorioDeFontes, gerarId, local, confirmacao, aviso, aoSalvar: () => navegacao.renderizarTelaAtual(),
});
const desfazer = criarDesfazer({
  repositorio, repositorioDoPlanejamento, hoje: relogio.hoje, aviso, local, aoDesfazer: atualizarMesesETela,
});
const acoes = criarAcoesDoMes({
  repositorio,
  planos: planosNosMeses,
  mesAberto: () => ({ ano: estado.ano, mes: estado.mes }),
  hoje: relogio.hoje,
  local,
  gerarId,
  dialogoLancamento: criarDialogoLancamento(elemento('dialogo-lancamento'), { local, seletorDeCategoria }),
  seletorDeCategoria,
  dialogoFonte: criarDialogoFonte(elemento('dialogo-fonte'), { local }),
  incluirFonte: acoesDasFontes.obterOuIncluir,
  dialogoCopia: criarDialogoCopia(elemento('dialogo-copia'), { local }),
  confirmacao,
  aviso,
  desfazer,
  aoMostrarLancamento: ({ tipo, dia }) => {
    estado.periodo = periodoDoDia(modoDeControle(), dia);
    lembrarGrupoDoMes(tipo, true);
  },
  aoSalvar: atualizarMesesETela,
  aoDigitarValor: (lancamentos) => { desfazer.retirar(); atualizarTotaisDoMes(lancamentos); reagendarAvisos(); },
  aoLerCupom: () => acoesDoCupom.lerCupom(),
});

const acoesDoPlanejamento = criarAcoesDoPlanejamento({
  repositorio: repositorioDoPlanejamento, gerarId, local, confirmacao, aviso, aoSalvar: atualizarMesesETela,
  haGastoComONome: planosNosMeses.haGastoComONome,
});
const acoesNasTelasDoPlanejamento = {
  aoSalvarReserva: proteger(acoesDoPlanejamento.salvarReserva),
  aoSalvarTetos: proteger(acoesDoPlanejamento.salvarTetos),
  aoIncluirObjetivo: proteger(acoesDoPlanejamento.incluirObjetivo),
  aoAlterarObjetivo: proteger(acoesDoPlanejamento.alterarObjetivo),
  aoAtualizarObjetivo: proteger(acoesDoPlanejamento.atualizarObjetivo),
  aoExcluirObjetivo: proteger(acoesDoPlanejamento.excluirObjetivo),
  aoIncluirDivida: proteger(acoesDoPlanejamento.incluirDivida),
  aoAlterarDivida: proteger(acoesDoPlanejamento.alterarDivida),
  aoExcluirDivida: proteger(acoesDoPlanejamento.excluirDivida),
};
const criarTelaDaArea = (area) => criarTelaPlanejamento(elemento(`painel-${area}`), { area, local, ...acoesNasTelasDoPlanejamento });
const telaReserva = criarTelaDaArea(AREA.RESERVA);
const telaTetos = criarTelaDaArea(AREA.TETOS);
const telaDividas = criarTelaDaArea(AREA.DIVIDAS);
const telaObjetivos = criarTelaDaArea(AREA.OBJETIVOS);

const acoesDasCategorias = criarAcoesDasCategorias({
  repositorio: repositorioDeCategorias,
  repositorioOrcamento: repositorio,
  repositorioPlanejamento: repositorioDoPlanejamento,
  anosSalvos: () => {
    const { ano } = relogio.hoje();
    return repositorio.anosSalvosEntre(ano - ANOS_COM_CATEGORIAS.antesDeHoje, ano + ANOS_COM_CATEGORIAS.depoisDeHoje);
  },
  gerarId,
  local,
  confirmacao,
  aviso,
  aoSalvar: () => { desfazer.retirar(); navegacao.renderizarTelaAtual(); reagendarAvisos(); },
});
/** Leitura de cupom fiscal: no APK com os plugins do cupom, leitor do Google, texto da foto e HTTP nativo. */
const pluginsDoCupom = obterPluginsDoCupom();
const buscasDoCupom = pluginsDoCupom.http
  ? criarBuscasNativas(pluginsDoCupom.http, TEMPO_LIMITE_DAS_CONSULTAS_MS)
  : criarBuscasNoNavegador();
const acoesDoCupom = criarAcoesDoCupom({
  leitor: criarLeitorDeCupom({
    leitorDeQr: pluginsDoCupom.leitorDeQr,
    leitorDeTexto: pluginsDoCupom.leitorDeTexto,
    tirarFoto: criarSeletorDeFoto(elemento('foto-do-cupom-camera')),
    escolherFoto: criarSeletorDeFoto(elemento('foto-do-cupom-galeria')),
  }),
  dialogoOrigem: criarDialogoOrigemDoCupom(elemento('dialogo-origem-cupom')),
  dialogoConferir: criarDialogoConferirCupom(elemento('dialogo-conferir-cupom'), { local, seletorDeCategoria }),
  consultarCnpj: criarConsultaDeCnpj({ endereco: ENDERECO_DA_CONSULTA_DE_CNPJ, buscarJson: buscasDoCupom.buscarJson }),
  consultarSefaz: criarConsultaDaSefaz({ buscarTexto: buscasDoCupom.buscarTexto }),
  repositorio,
  repositorioLojas: criarRepositorioLojas({ armazenamento }),
  incluirCategoria: acoesDasCategorias.incluir,
  hoje: relogio.hoje,
  mesAberto: () => ({ ano: estado.ano, mes: estado.mes }),
  gerarId,
  local,
  confirmacao,
  aviso,
  aoSalvar: () => { desfazer.retirar(); navegacao.renderizarTelaAtual(); reagendarAvisos(); },
});

const telaCategorias = criarTelaCategorias(elemento('painel-categorias'), {
  local,
  aoIncluir: proteger(acoesDasCategorias.incluir),
  aoAlterar: proteger(acoesDasCategorias.alterar),
  aoMover: proteger(acoesDasCategorias.mover),
  aoExcluir: proteger(acoesDasCategorias.excluir),
});

const telaFontes = criarTelaFontes(elemento('painel-fontes'), {
  local,
  idDoNome: acoesDasFontes.idDoNome,
  aoIncluir: proteger(acoesDasFontes.obterOuIncluir),
  aoRenomear: proteger(acoesDasFontes.renomear),
  aoExcluir: proteger(acoesDasFontes.excluir),
});

const acoesDasTarefas = criarAcoesDasTarefas({
  repositorio: repositorioDeTarefas,
  hoje: relogio.hoje,
  gerarId,
  local,
  confirmacao,
  aoSalvar: () => navegacao.renderizarTelaAtual(),
});
const tarefasNaTelaPropria = criarPainelTarefas(elemento('painel-tarefas'), {
  local,
  aoIncluir: proteger(acoesDasTarefas.incluir),
  aoRenomear: proteger(acoesDasTarefas.renomear),
  aoMarcarComoFeita: proteger(acoesDasTarefas.marcarComoFeita),
  aoExcluir: proteger(acoesDasTarefas.excluir),
  aoFiltrar: (situacao) => { estado.situacaoDasTarefas = situacao; navegacao.renderizarTelaAtual(); },
});

const faixaDoDolar = criarFaixaDoDolar(elemento('faixa-dolar'), { local });
const faixaDeVencimentos = criarFaixaDeVencimentos(elemento('faixa-vencimentos'), {
  local,
  aoVerContas: proteger(() => abrirContasDe(relogio.hoje())),
  aoDispensar: () => { avisoDispensado.dispensarEm(relogio.hoje()); faixaDeVencimentos.esconder(); },
});
const faixaDeTetos = criarFaixaDeTetos(elemento('faixa-tetos'), {
  local, aoVerTetos: () => navegacao.abrirTela(AREA.TETOS),
});
const conviteDeAvisos = criarConviteDeAvisos(elemento('convite-avisos'), {
  local,
  aoLigar: () => { conviteDeAvisos.esconder(); ligarAvisos('avisos', 'avisosDeVersao'); },
  aoRecusar: () => { conviteDeAvisos.esconder(); alterarPreferencia('avisos', AVISOS.DESLIGADOS); },
});
const seletorDeMes = criarSeletorDeMes(elemento('seletor-mes'), {
  local,
  aoSelecionarMes: proteger((mes) => mudarMes({ mes })),
  aoDeslocarMes: proteger(deslocarMesAberto),
  aoTrocarAno: proteger((deslocamento) => mudarMes({ ano: estado.ano + deslocamento })),
});
const resumoDoMes = criarResumoDoMes(elemento('resumo-do-mes'), { local });
const grade = criarGradeDoMes(elemento('grade-do-mes'), {
  local,
  aoAlterarValor: proteger(acoes.alterarValor),
  aoAlterarDescricao: proteger(acoes.alterarDescricao),
  aoMarcarPagamento: proteger(acoes.marcarPagamento),
  aoCategorizar: proteger(acoes.categorizar),
  aoTrocarFonte: proteger(acoes.trocarFonte),
  aoEditar: proteger(acoes.editar),
  aoExcluir: proteger(acoes.excluir),
  aoAdicionar: proteger(acoes.incluir),
  aoTrocarPeriodo: abrirPeriodo,
  aoAlternarGrupo: lembrarGrupoDoMes,
});
const painelContas = criarPainelContasAPagar(elemento('painel-contas'), {
  local,
  aoTrocarMes: proteger(deslocarMesAberto),
  aoTrocarPeriodo: abrirPeriodo,
  aoMarcarPagamento: proteger(acoes.marcarPagamento),
  aoMarcarPagamentoEm: proteger(acoes.marcarPagamentoEm),
});
const painelComparacao = criarPainelComparacao(elemento('painel-comparacao'), {
  local, aoTrocarMes: proteger(deslocarMesAberto), aoTrocarPeriodo: abrirPeriodo,
});
const painelPorFonte = criarPainelPorFonte(elemento('painel-por-fonte'), {
  local,
  aoTrocarPeriodo: proteger(deslocarPeriodoPorFonte),
  aoTrocarVisao: trocarVisaoPorFonte,
  aoCadastrarFontes: () => navegacao.abrirTela('fontes'),
});
const painelGrafico = criarPainelGraficoDeGastos(elemento('painel-grafico'), {
  local, aoTrocarMes: proteger(deslocarMesAberto), aoTrocarPeriodo: abrirPeriodo,
});
const painelEvolucao = criarPainelEvolucao(elemento('painel-evolucao'), {
  local,
  aoTrocarAno: proteger(deslocarAnoDoPainel),
  aoEscolherAnoComparado: proteger((ano) => { estado.anoComparado = ano; navegacao.renderizarTelaAtual(); }),
});
const painelAnual = criarPainelAnual(elemento('painel-anual'), { local, aoTrocarAno: proteger(deslocarAnoDoPainel) });
const telaBoasVindas = criarTelaBoasVindas(elemento('tela-boas-vindas'), {
  local,
  linhasDoModelo: () => linhasDoPrimeiroUso(modeloDoAnoNovo()),
  aoEscolherModo: (modo) => alterarPreferencia('modo', modo),
  aoConcluir: proteger(comecarComOsValores),
  emTeste,
});
const telaAssinatura = criarTelaAssinatura(elemento('tela-assinatura'), {
  local, licenciamento, documentosLegais: DOCUMENTOS_LEGAIS, emTeste,
  aoLiberar: () => { marcarTeste(undefined); navegacao.liberarEAbrir(primeiraTela()); },
  aoContinuarTeste: () => navegacao.abrirTela('mes'),
});
const faixaDoTeste = criarFaixaDoTeste(elemento('faixa-teste'), { local, aoAssinar: () => navegacao.abrirTela('assinatura') });
const menuLateral = criarMenuLateral(elemento('menu-lateral'), elemento('botao-menu'), {
  aoEscolherTela: (nome) => navegacao.abrirTela(nome),
  aoAlterarPreferencia: escolherNoMenu,
});
const barraInferior = criarBarraInferior(elemento('barra-inferior'), {
  aoEscolherTela: (nome) => navegacao.abrirTela(nome),
  aoLancarGasto: proteger(lancarGasto),
});
if (window.visualViewport) esconderBarraComTeclado(elemento('barra-inferior'), window.visualViewport);
const telaPlanos = criarTelaPlanos(elemento('painel-planos'), { local, aoEscolherTela: (nome) => navegacao.abrirTela(nome) });
const seletorDeIdioma = criarSeletorDeIdioma(elemento('seletor-de-idioma'), {
  local, aoEscolherIdioma: (idioma) => alterarPreferencia('idioma', idioma),
});
const seletorDeModo = criarSeletorDeModo(elemento('botao-visualizacao'), {
  local, aoTrocarModo: (modo) => alterarPreferencia('modo', modo),
});

const telaBackup = prepararBackup();

const botaoDeValores = criarBotaoDeValores(elemento('botao-valores'), {
  local, aoAlternar: (valores) => alterarPreferencia('valores', valores),
});

const rastro = criarRastro(elemento('rastro'), { local, aoEscolherTela: (nome) => navegacao.abrirTela(nome) });

const navegacao = criarNavegacao({
  telas: {
    assinatura: { renderizar: () => telaAssinatura.renderizar() },
    'boas-vindas': { renderizar: () => telaBoasVindas.renderizar() },
    mes: { renderizar: proteger(renderizarMes) },
    tarefas: { renderizar: proteger(renderizarTelaDasTarefas) },
    backup: { renderizar: renderizarBackup, aoAbrir: atualizarDataDoUltimoBackup },
    contas: { renderizar: proteger(renderizarContas) },
    planos: { renderizar: proteger(renderizarPlanos) },
    [AREA.RESERVA]: { renderizar: proteger(renderizarReserva) },
    [AREA.TETOS]: { renderizar: proteger(renderizarTetos) },
    [AREA.DIVIDAS]: { renderizar: proteger(renderizarDividas) },
    [AREA.OBJETIVOS]: { renderizar: proteger(renderizarObjetivos) },
    categorias: { renderizar: () => telaCategorias.renderizar({ grupos: descreverCadastro(local) }) },
    fontes: { renderizar: () => telaFontes.renderizar({ fontes: acoesDasFontes.fontes() }) },
    comparacao: { renderizar: proteger(renderizarComparacao) },
    'por-fonte': { renderizar: proteger(renderizarPorFonte) },
    grafico: { renderizar: proteger(renderizarGrafico) },
    evolucao: { renderizar: proteger(renderizarEvolucao), aoAbrir: abrirPainelNoAnoAberto },
    anual: { renderizar: proteger(renderizarPainelAnual), aoAbrir: abrirPainelNoAnoAberto },
  },
  secoes: document.querySelectorAll('[data-tela-conteudo]'),
  topo: document.querySelector('.topo'),
  aoTrocarTela: (nome) => { menuLateral.marcarTelaAtual(nome); barraInferior.marcarTelaAtual(nome); rastro.renderizar(nome); },
  telaInicial: 'mes',
  bloqueadaEm: 'assinatura',
});

elemento('botao-copiar-mes').addEventListener('click', proteger(acoes.copiarParaMesesSeguintes));
elemento('botao-assinar').addEventListener('click', () => { elemento('menu-lateral').close(); navegacao.abrirTela('assinatura'); });
elemento('botao-tarefas').addEventListener('click', () => navegacao.abrirTela('tarefas'));
elemento('botao-contas').addEventListener('click', () => navegacao.abrirTela('contas'));
document.querySelector('.conteudo').addEventListener('click', (evento) => {
  const botaoDeVoltar = evento.target.closest('.botao-voltar[data-tela]');
  if (botaoDeVoltar) navegacao.abrirTela(botaoDeVoltar.dataset.tela);
});

// ── Telas ───────────────────────────────────────────────────────────────────
/** Enquanto a pessoa não escolheu, o app mostra o modo quinzenal (o de quem já usava). */
function modoDeControle() {
  return preferencias.obter().modo ?? MODO.QUINZENAL;
}

/** Anos ainda não abertos nascem no idioma e no modo atuais. */
function modeloDoAnoNovo() {
  return { idioma: preferencias.obter().idioma, modo: modoDeControle() };
}

/** O aviso é sempre sobre hoje, qualquer que seja o mês aberto na tela: o que vence hoje e o que já atrasou. */
function renderizarAvisoDeHoje() {
  const hoje = relogio.hoje();
  if (avisoDispensado.foiDispensadoEm(hoje)) return faixaDeVencimentos.esconder();
  const doMesDeHoje = repositorio.obterMes(hoje.ano, hoje.mes);
  faixaDeVencimentos.renderizar(
    vencimentosDoDia(doMesDeHoje, hoje.dia),
    contasAtrasadasAteHoje(mesesAnterioresSalvos(hoje, MESES_DE_ATRASO_PROCURADOS), doMesDeHoje, hoje),
  );
}

/** Os `quantidade` meses antes de `referencia`, do mais antigo ao mais recente; consultar não cria anos. */
function mesesAnterioresSalvos(referencia, quantidade) {
  return Array.from({ length: quantidade }, (_, indice) => deslocarMes(referencia, indice - quantidade))
    .map(({ ano, mes }) => ({ ano, mes, lancamentos: repositorio.obterMesSalvo(ano, mes) }));
}

/** Teto por categoria: avisa na tela do mês quando uma categoria chega a 80% do teto. */
function renderizarAvisoDosTetos() {
  faixaDeTetos.renderizar(tetosEmAlerta(acoesDoPlanejamento.planejamento().tetos, acoes.lancamentosDoMes()));
}

function renderizarCotacaoDoDolar() {
  faixaDoDolar.renderizar({ cotacao: cotacaoDoDolar.ultima(), hoje: relogio.hoje() });
}

/**
 * Busca a cotação ao abrir o app e ao voltar para ele; só a faixa é redesenhada, para não tirar o foco
 * de um campo em edição. Sem internet, continua a última cotação guardada.
 */
function atualizarCotacaoDoDolar() {
  cotacaoDoDolar.atualizar()
    .then(renderizarCotacaoDoDolar)
    .catch((erro) => console.warn('Cotação do dólar não atualizada; fica a última guardada.', erro));
}

/** Só no app instalado, uma vez: convida a ligar os avisos no celular. */
function renderizarConviteDeAvisos() {
  if (!notificacoes || !preferencias.aindaNaoRespondeuSobreAvisos()) return conviteDeAvisos.esconder();
  conviteDeAvisos.renderizar(preferencias.obter().horarioDosAvisos);
}

// ── Período aberto ──────────────────────────────────────────────────────────
/** O mês inteiro ou, no modo quinzenal, a quinzena escolhida nas abas: a mesma em todas as telas. */
function intervaloAberto({ ano, mes } = estado) {
  const periodos = periodosDoMes(modoDeControle(), ano, mes);
  return periodos.find(({ periodo }) => periodo === estado.periodo) ?? periodos[0];
}

function lancamentosDoPeriodoAberto() {
  return lancamentosDoIntervalo(acoes.lancamentosDoMes(), intervaloAberto());
}

/** O que as abas de quinzena dos relatórios precisam saber. */
function abasDoPeriodoAberto() {
  return {
    periodos: periodosDoMes(modoDeControle(), estado.ano, estado.mes).map(({ periodo }) => periodo),
    periodo: intervaloAberto().periodo,
  };
}

function abrirPeriodo(periodo) {
  estado.periodo = periodo;
  navegacao.renderizarTelaAtual();
}

function renderizarMes() {
  renderizarCotacaoDoDolar();
  renderizarAvisoDeHoje();
  renderizarAvisoDosTetos();
  renderizarConviteDeAvisos();
  const hoje = relogio.hoje();
  seletorDeMes.renderizar({
    ano: estado.ano,
    mesSelecionado: estado.mes,
    mesAtual: estado.ano === hoje.ano ? hoje.mes : undefined,
  });
  const lancamentos = acoes.lancamentosDoMes();
  const doPeriodo = lancamentosDoPeriodoAberto();
  resumoDoMes.renderizar({ periodo: intervaloAberto().periodo, lancamentos: doPeriodo });
  renderizarFaltaPagar(doPeriodo);
  grade.renderizar({
    modo: modoDeControle(),
    ano: estado.ano,
    mes: estado.mes,
    lancamentos,
    periodoAtivo: estado.periodo,
    gruposFechados: gruposFechadosNoMes(),
  });
  renderizarResumoDasTarefas();
}

function renderizarTelaDasTarefas() {
  tarefasNaTelaPropria.renderizar({
    tarefas: acoesDasTarefas.tarefas(),
    hoje: relogio.hoje(),
    situacao: estado.situacaoDasTarefas,
  });
  renderizarResumoDasTarefas();
}

function tarefasAbertas() {
  return organizarTarefas(acoesDasTarefas.tarefas()).abertas;
}

function lembrarGrupoDoMes(tipo, aberto) {
  preferencias.alterar({ [PREFERENCIA_DO_GRUPO[tipo]]: aberto ? GRUPO_DO_MES.ABERTO : GRUPO_DO_MES.FECHADO });
}

function gruposFechadosNoMes() {
  return Object.keys(PREFERENCIA_DO_GRUPO).filter((tipo) => preferencias.obter()[PREFERENCIA_DO_GRUPO[tipo]] === GRUPO_DO_MES.FECHADO);
}

/** Durante a digitação de um valor: a lista não é redesenhada, para o campo não perder o foco. */
function atualizarTotaisDoMes(lancamentos) {
  const doPeriodo = lancamentosDoIntervalo(lancamentos, intervaloAberto());
  resumoDoMes.atualizar(doPeriodo);
  grade.atualizarTotais(lancamentos);
  renderizarFaltaPagar(doPeriodo);
}

/** No atalho "Contas a pagar": quanto falta, ou que está tudo pago no período aberto. Sem conta com valor, não diz nada. */
function renderizarFaltaPagar(lancamentos) {
  const { totalEmAberto, totalDoMes } = resumirContasAPagar(lancamentos, estado, relogio.hoje());
  const faltaPagar = elemento('falta-pagar');
  faltaPagar.hidden = totalDoMes === 0;
  faltaPagar.textContent = totalEmAberto === 0 ? local.t(modoDeControle() === MODO.QUINZENAL ? 'contas.tudoPagoNaQuinzena' : 'contas.tudoPago') : local.t('mes.faltaPagar', { valor: local.formatarMoeda(totalEmAberto) });
}

/** Quantas tarefas faltam: no menu, abaixo de "Tarefas", e no contador do botão Tarefas da tela do mês. */
function renderizarResumoDasTarefas() {
  const abertas = tarefasAbertas().length;
  elemento('descricao-tarefas').textContent = abertas === 0 ? local.t('tarefas.tudoConcluido') : local.t('tarefas.abertas', { n: abertas });
  const contador = elemento('contador-tarefas');
  contador.hidden = abertas === 0;
  contador.textContent = String(abertas);
}

/** No modo quinzenal, cada quinzena com o seu resumo. No mês de hoje, as não pagas dos meses anteriores aparecem junto. */
function renderizarContas() {
  const mesAberto = { ano: estado.ano, mes: estado.mes };
  const hoje = relogio.hoje();
  const lancamentos = acoes.lancamentosDoMes();
  const ehOMesDeHoje = mesAberto.ano === hoje.ano && mesAberto.mes === hoje.mes;
  painelContas.renderizar({
    ...mesAberto,
    resumo: resumirContasAPagar(lancamentos, mesAberto, hoje),
    periodos: periodosDoMes(modoDeControle(), mesAberto.ano, mesAberto.mes).map((intervalo) => ({
      periodo: intervalo.periodo,
      resumo: resumirContasAPagar(lancamentosDoIntervalo(lancamentos, intervalo), mesAberto, hoje),
    })),
    periodoAtivo: estado.periodo,
    atrasadasAnteriores: ehOMesDeHoje
      ? contasAtrasadasDeMesesAnteriores(mesesAnterioresSalvos(hoje, MESES_DE_ATRASO_PROCURADOS)) : undefined,
  });
}

function renderizarComparacao() {
  const mes = { ano: estado.ano, mes: estado.mes };
  const mesAnterior = deslocarMes(mes, -1);
  const doMesAnterior = lancamentosDoIntervalo(repositorio.obterMes(mesAnterior.ano, mesAnterior.mes), intervaloAberto(mesAnterior));
  painelComparacao.renderizar({
    mes, mesAnterior, ...abasDoPeriodoAberto(), comparacao: compararMeses(lancamentosDoPeriodoAberto(), doMesAnterior),
  });
}

function renderizarPorFonte() {
  const { ano, mes, porFonteNoAno } = estado;
  const { periodos, periodo } = abasDoPeriodoAberto();
  const lancamentos = porFonteNoAno ? repositorio.obterAno(ano).flat() : lancamentosDoPeriodoAberto();
  painelPorFonte.renderizar({
    visao: porFonteNoAno ? VISAO_DO_ANO : periodo, periodos, ano, mes, totais: totalizar(lancamentos), fontes: detalharPorFonte(lancamentos),
  });
}

function renderizarGrafico() {
  const lancamentos = lancamentosDoPeriodoAberto();
  const resumo = resumirGastosPorCategoria(lancamentos);
  painelGrafico.renderizar({
    ano: estado.ano, mes: estado.mes, ...abasDoPeriodoAberto(), resumo, regra: compararCom503020(resumo, totalizar(lancamentos).recebido),
  });
}

/** Os 12 meses ou as 24 quinzenas do ano, conforme a visão escolhida. */
function anoEmPeriodos(ano) {
  return dividirAnoEmPeriodos(repositorio.obterAno(ano), modoDeControle(), ano);
}

/** Só entram na comparação anos que já têm lançamentos no aparelho: consultar não cria o ano. */
function renderizarEvolucao() {
  const ano = estado.anoDoPainel;
  const hoje = relogio.hoje();
  const anosParaComparar = repositorio
    .anosSalvosEntre(hoje.ano - ANOS_PROCURADOS.antesDeHoje, hoje.ano + ANOS_PROCURADOS.depoisDeHoje)
    .filter((anoSalvo) => anoSalvo !== ano);
  const anoPretendido = estado.anoComparado === ANO_ANTERIOR ? ano - 1 : estado.anoComparado;
  const anoComparado = anosParaComparar.includes(anoPretendido) ? anoPretendido : undefined;
  const gastosPorPeriodo = (anoConsultado) => anoEmPeriodos(anoConsultado).map(({ lancamentos }) => totalizar(lancamentos).gasto);
  const periodos = anoEmPeriodos(ano);
  const evolucao = resumirEvolucaoDosGastos({
    gastosDoAno: gastosPorPeriodo(ano),
    gastosDoAnoComparado: anoComparado === undefined ? undefined : gastosPorPeriodo(anoComparado),
    gastosDoDezembroAnterior: repositorio.existeAnoSalvo(ano - 1) ? gastosPorPeriodo(ano - 1).slice(-periodos.length / MESES_NO_ANO) : undefined,
  });
  painelEvolucao.renderizar({
    ano, anoComparado, anosParaComparar, periodos, evolucao, inflacao: inflacaoDaComparacao(ano, anoComparado, gastosPorPeriodo),
  });
}

/**
 * Comparando com um ano mais antigo, em real: o ano comparado também aparece corrigido pelo IPCA,
 * para separar o que é gasto a mais do que é só preço subindo.
 */
function inflacaoDaComparacao(ano, anoComparado, gastosPorPeriodo) {
  if (anoComparado === undefined || preferencias.obter().moeda !== MOEDA_DO_IPCA) return undefined;
  const inflacao = inflacaoEntreAnos(anoComparado, ano);
  if (!inflacao) return undefined;
  const corrigidos = corrigirPelaInflacao(gastosPorPeriodo(anoComparado), inflacao);
  return { ...inflacao, gastosCorrigidos: corrigidos, totalCorrigidoCentavos: corrigidos.reduce((soma, valor) => soma + valor, 0) };
}

/** Relatórios por ano abrem no ano do mês aberto e depois andam sozinhos, sem mudar o mês aberto. */
function abrirPainelNoAnoAberto() {
  estado.anoDoPainel = estado.ano;
}

/** Quem veio de um aviso cai na quinzena de hoje, que é onde está a conta avisada. */
function abrirContasDe({ ano, mes }) {
  mudarMesSemRedesenhar({ ano, mes });
  estado.periodo = periodoDoDia(modoDeControle(), relogio.hoje().dia);
  navegacao.abrirTela('contas');
}

function deslocarAnoDoPainel(deslocamento) {
  estado.anoDoPainel += deslocamento;
  prepararAno(estado.anoDoPainel);
  navegacao.renderizarTelaAtual();
}

function renderizarPainelAnual() {
  const periodos = anoEmPeriodos(estado.anoDoPainel);
  const lancamentosDoAno = periodos.flatMap(({ lancamentos }) => lancamentos);
  const resumo = resumirAno(periodos.map(({ lancamentos }) => lancamentos));
  const gastosPorCategoria = resumirGastosPorCategoria(lancamentosDoAno);
  painelAnual.renderizar({
    ano: estado.anoDoPainel, periodos, resumo, gastosPorCategoria, regra: compararCom503020(gastosPorCategoria, resumo.recebido),
    saldosPorFonte: totalizarPorFonte(lancamentosDoAno),
  });
}

/** O mês de hoje e os anteriores usados para saber o custo do básico e a renda de costume. */
function ultimosMesesSalvos() {
  const hoje = relogio.hoje();
  return [...mesesAnterioresSalvos(hoje, MESES_DE_HISTORICO - 1), { lancamentos: repositorio.obterMesSalvo(hoje.ano, hoje.mes) }]
    .map(({ lancamentos }) => lancamentos);
}

function situacaoAtualDaReserva() {
  return situacaoDaReserva(repositorioDoPlanejamento.obter().reserva, custoMensalDoBasico(ultimosMesesSalvos()));
}

/** Depois de mudar lançamentos ou o planejamento: os planos acompanham, a tela se redesenha e os avisos são refeitos. */
function atualizarMesesETela() {
  desfazer.retirar();
  planosNosMeses.sincronizar();
  navegacao.renderizarTelaAtual();
  reagendarAvisos();
}

/** Abrir um ano distante o cria no aparelho; os planos que ainda estiverem correndo entram nele. */
function prepararAno(ano) {
  if (!repositorio.existeAnoSalvo(ano)) repositorio.obterAno(ano);
  planosNosMeses.sincronizar();
}

/** O que os formulários dos planos usam para sugerir quinzena, dia e primeiro mês. */
function baseDosPlanos() {
  return { modo: modoDeControle(), hoje: relogio.hoje() };
}

/** O "+" da barra: o gasto entra no mês aberto, em qualquer dia dele, e a tela do mês mostra o resultado. */
function lancarGasto() {
  navegacao.abrirTela('mes');
  return acoes.incluir(TIPO.DESPESA, { primeiroDia: 1, ultimoDia: diasNoMes(estado.ano, estado.mes) });
}

/** Fim do primeiro uso: os meses recebem o que foi respondido, e o app abre no mês de hoje. */
function comecarComOsValores(valores) {
  preencherPrimeirosMeses(valores, { repositorio, hoje: relogio.hoje(), gerarId });
  navegacao.abrirTela('mes');
  reagendarAvisos();
}

function renderizarPlanos() {
  const { tetos, dividas, objetivos } = acoesDoPlanejamento.planejamento();
  telaPlanos.renderizar({
    reserva: situacaoAtualDaReserva(), tetos: avaliarTetos(tetos, acoes.lancamentosDoMes()), dividas: resumirDividas(dividas), objetivos,
  });
}

/** A reserva é medida pelo básico dos últimos meses. */
function renderizarReserva() {
  const { agenda } = acoesDoPlanejamento.planejamento().reserva;
  telaReserva.renderizar({ ...baseDosPlanos(), reserva: { ...situacaoAtualDaReserva(), agenda } });
}

/** Os tetos são conferidos no mês aberto. */
function renderizarTetos() {
  const { tetos } = acoesDoPlanejamento.planejamento();
  telaTetos.renderizar({
    ...baseDosPlanos(),
    mes: { ano: estado.ano, mes: estado.mes },
    tetos: avaliarTetos(tetos, acoes.lancamentosDoMes()),
    tetosDefinidos: tetos,
  });
}

/** As dívidas e as parcelas que já ocupam os próximos meses, contra a renda de costume. */
function renderizarDividas() {
  const proximosMeses = mesesSeguintes(relogio.hoje(), MESES_DE_COMPROMISSO).map(({ ano, mes }) => repositorio.obterMesSalvo(ano, mes));
  telaDividas.renderizar({
    ...baseDosPlanos(),
    dividas: resumirDividas(acoesDoPlanejamento.planejamento().dividas),
    compromissoFuturo: compromissoDasParcelas(proximosMeses, rendaDeCostume()),
  });
}

/** Média do que entrou nos últimos meses com algum recebimento. */
function rendaDeCostume() {
  const recebidos = ultimosMesesSalvos().map((lancamentos) => totalizar(lancamentos).recebido).filter((valor) => valor > 0);
  return recebidos.length === 0 ? 0 : Math.round(recebidos.reduce((soma, valor) => soma + valor, 0) / recebidos.length);
}

function renderizarObjetivos() {
  telaObjetivos.renderizar({
    ...baseDosPlanos(),
    objetivos: acoesDoPlanejamento.planejamento().objetivos.map((objetivo) => {
      const { mes, guardadoNoMesCentavos } = planosNosMeses.partidaDoObjetivo(objetivo);
      return { objetivo, plano: planoDoObjetivo(objetivo, mes, { guardadoNoMesCentavos }) };
    }),
  });
}

function mudarMes(alteracao) {
  mudarMesSemRedesenhar(alteracao);
  navegacao.renderizarTelaAtual();
}

function mudarMesSemRedesenhar({ ano = estado.ano, mes = estado.mes }) {
  Object.assign(estado, { ano, mes });
  prepararAno(ano);
}

function deslocarMesAberto(deslocamento) {
  mudarMes(deslocarMes(estado, deslocamento));
}

function trocarVisaoPorFonte(visao) {
  estado.porFonteNoAno = visao === VISAO_DO_ANO;
  if (!estado.porFonteNoAno) estado.periodo = visao;
  navegacao.renderizarTelaAtual();
}

function deslocarPeriodoPorFonte(deslocamento) {
  if (estado.porFonteNoAno) return mudarMes({ ano: estado.ano + deslocamento });
  deslocarMesAberto(deslocamento);
}

// ── Preferências ────────────────────────────────────────────────────────────
/** Avisos e bloqueio precisam de permissão ou da trava do aparelho; o resto muda direto. */
function escolherNoMenu(nome, valor) {
  const ehAviso = nome === 'avisos' || nome === 'avisosDeVersao';
  if (ehAviso && valor === AVISOS.LIGADOS) return ligarAvisos(nome);
  if (nome === 'bloqueio') return bloqueioDoApp?.mudarOpcao(valor);
  alterarPreferencia(nome, valor);
}

function alterarPreferencia(nome, valor) {
  aplicarPreferencias(preferencias.alterar({ [nome]: valor }));
  if (nome === 'modo') estado.periodo = periodoDoDia(valor, relogio.hoje().dia);
  navegacao.renderizarTelaAtual();
  reagendarAvisos();
  configurarAvisoDeVersao();
}

/** Liga os avisos só com a permissão de notificação do celular; sem ela, explica onde permitir. */
async function ligarAvisos(...nomes) {
  const permitido = (await notificacoes.temPermissao()) || (await notificacoes.pedirPermissao());
  if (!permitido) aviso.mostrar(local.t('notificacao.semPermissao'));
  for (const nome of nomes) alterarPreferencia(nome, permitido ? AVISOS.LIGADOS : AVISOS.DESLIGADOS);
}

/** Com o app fechado, o Android procura versão nova a cada poucas horas e avisa quando há novidade. */
function configurarAvisoDeVersao() {
  avisoDeVersao?.configurar(preferencias.obter().avisosDeVersao === AVISOS.LIGADOS)
    .catch((erro) => console.warn('Aviso de versão nova não configurado.', erro));
}

function reagendarAvisos() {
  agendador.reagendar().catch((erro) => console.warn('Avisos de vencimento não reagendados.', erro));
}

function prepararAvisosNoCelular() {
  if (!notificacoes) return;
  elemento('preferencia-avisos').hidden = false;
  elemento('preferencia-avisos-de-versao').hidden = !avisoDeVersao;
  const horarios = elemento('horario-dos-avisos');
  horarios.addEventListener('change', () => alterarPreferencia('horarioDosAvisos', horarios.value));
  notificacoes.prepararCanal(local.t('notificacao.canal'));
  notificacoes.aoTocar(proteger(abrirContasDe));
  reagendarAvisos();
  configurarAvisoDeVersao();
}

/** Tema, idioma, moeda, modo e valores à vista valem para a página inteira: textos fixos, topo, menu e tela aberta. */
function aplicarPreferencias(atuais) {
  document.documentElement.dataset.tema = atuais.tema;
  document.documentElement.lang = atuais.idioma;
  local.configurar(atuais);
  elemento('descricao-lancamentos').dataset.i18n = `menu.lancamentos.${modoDeControle()}`;
  aplicarTextosNaPagina(document, local);
  menuLateral.marcarPreferencias(atuais);
  seletorDeIdioma.renderizar(atuais.idioma);
  seletorDeModo.renderizar(modoDeControle());
  botaoDeValores.renderizar(atuais.valores);
  renderizarHorariosDosAvisos(atuais.horarioDosAvisos);
  renderizarPrazosDoBloqueio(atuais.prazoDoBloqueio);
  renderizarResumoDasTarefas();
}

function renderizarPrazosDoBloqueio(prazoEscolhido) {
  elemento('prazo-do-bloqueio').innerHTML = PRAZOS_DO_BLOQUEIO_EM_MINUTOS.map((prazo) =>
    `<option value="${prazo}" ${prazo === prazoEscolhido ? 'selected' : ''}>${local.t(`preferencias.bloqueio.prazo.${prazo}`)}</option>`).join('');
}

function renderizarHorariosDosAvisos(horarioEscolhido) {
  elemento('horario-dos-avisos').innerHTML = HORARIOS_DOS_AVISOS.map((horario) =>
    `<option value="${horario}" ${horario === horarioEscolhido ? 'selected' : ''}>${local.formatarHorario(horario)}</option>`).join('');
}

/**
 * No app instalado, com os plugins: a opção de bloqueio aparece no menu e, ligada, o app só
 * mostra os dados depois da trava do aparelho. Sem os plugins (navegador), o app nunca fica bloqueado.
 */
function prepararBloqueio() {
  const telaDeBloqueio = criarTelaDeBloqueio(elemento('tela-bloqueio'), { aoDesbloquear: () => bloqueioDoApp?.desbloquear() });
  const plugins = obterPluginsDoBloqueio();
  if (!plugins) {
    telaDeBloqueio.esconder();
    return undefined;
  }
  elemento('preferencia-bloqueio').hidden = false;
  const prazos = elemento('prazo-do-bloqueio');
  prazos.addEventListener('change', () => alterarPreferencia('prazoDoBloqueio', prazos.value));
  const bloqueio = criarBloqueioDoApp({
    plataforma: criarBloqueioNativo(plugins),
    lerPreferencias: preferencias.obter,
    salvarOpcao: (valor) => alterarPreferencia('bloqueio', valor),
    agora: Date.now,
    tela: telaDeBloqueio,
    textosDaConfirmacao: () => ({ titulo: 'LivreSim', motivo: local.t('bloqueio.motivo'), cancelar: local.t('bloqueio.cancelar') }),
    avisarQueNaoHaTrava: () => aviso.mostrar(local.t('bloqueio.semTrava')),
  });
  bloqueio.iniciar().catch((erro) => console.warn('Bloqueio do app não iniciado; o botão Desbloquear tenta de novo.', erro));
  return bloqueio;
}

function prepararBotaoVoltar() {
  const plugin = obterPluginDoBotaoVoltar();
  if (!plugin) return;
  const botaoVoltar = criarBotaoVoltarNativo(plugin);
  botaoVoltar.aoVoltar(criarBotaoVoltar({
    estaBloqueado: () => 'bloqueado' in document.documentElement.dataset,
    seletorDeIdioma,
    navegacao,
    minimizar: botaoVoltar.minimizar,
  }));
}

// ── Backup ──────────────────────────────────────────────────────────────────
/**
 * No app instalado: a opção Backup aparece no menu, o primeiro backup sai logo depois de abrir (quem acabou
 * de atualizar o app já fica coberto) e, ao sair do app, o que estiver pendente é gravado na hora.
 */
function prepararBackup() {
  if (!backupDoApp) return undefined;
  elemento('opcao-backup').hidden = false;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'hidden') return;
    backupDoApp.gravarPendente().catch((erro) => console.warn('Backup pendente não gravado ao sair do app.', erro));
  });
  try {
    backupDoApp.agendarGravacao();
  } catch (erro) {
    console.warn('Primeiro backup não agendado; sai na próxima mudança.', erro);
  }
  return criarTelaBackup(elemento('painel-backup'), {
    local,
    podeExportar: arquivosDeBackup.podeCompartilhar,
    podeAbrirConfiguracoes: arquivosDeBackup.podeAbrirConfiguracoes,
    aoFazerBackup: fazerBackupAgora,
    aoExportar: exportarBackup,
    aoRestaurar: restaurarBackupDeArquivo,
    aoAbrirConfiguracoes: () => arquivosDeBackup.abrirConfiguracoesDoBackup()
      .catch((erro) => console.warn('Configurações de backup do Android não abertas.', erro)),
  });
}

function renderizarBackup() {
  telaBackup?.renderizar({ ultimoBackup: estado.ultimoBackup });
}

function atualizarDataDoUltimoBackup() {
  backupDoApp?.dataDoUltimoBackup()
    .then((data) => { estado.ultimoBackup = data; navegacao.renderizarTelaAtual(); })
    .catch((erro) => console.warn('Data do último backup não lida.', erro));
}

async function fazerBackupAgora() {
  try {
    const geradoEm = await backupDoApp.gravarAgora();
    aviso.mostrar(local.t(geradoEm ? 'backup.feito' : 'backup.nadaParaGuardar'));
  } catch (erro) {
    console.warn('Backup não gravado.', erro);
    aviso.mostrar(local.t('backup.erro.gravar'));
  }
  atualizarDataDoUltimoBackup();
}

/** Fechar o "compartilhar" sem escolher nada não é erro. */
const ehCompartilhamentoCancelado = (erro) => /cancel/i.test(String(erro?.message));

async function exportarBackup() {
  const { ano, mes, dia } = relogio.hoje();
  const data = [ano, mes + 1, dia].map((parte) => String(parte).padStart(2, '0')).join('-');
  try {
    await arquivosDeBackup.compartilhar({
      texto: backupDoApp.textoParaExportar(),
      nomeDoArquivo: `livresim-backup-${data}.json`,
      titulo: local.t('backup.tituloDoCompartilhamento'),
    });
  } catch (erro) {
    if (ehCompartilhamentoCancelado(erro)) return;
    console.warn('Backup não exportado.', erro);
    aviso.mostrar(local.t('backup.erro.exportar'));
  }
}

/** Depois de restaurar, o app recomeça para todas as telas lerem os dados novos (o aviso aparece na abertura). */
async function restaurarBackupDeArquivo(texto) {
  try {
    const restaurado = await backupDoApp.restaurarDeArquivo(texto, (backup) => confirmacao.perguntar({
      texto: local.t('backup.confirmarRestauracao', { data: local.formatarData(backup.geradoEm) }),
      rotuloDeConfirmar: local.t('backup.restaurarAgora'),
    }));
    if (restaurado) window.location.reload();
  } catch (erro) {
    if (erro instanceof ErroBackupRecusado) return aviso.mostrar(local.t(`backup.recusado.${erro.motivo}`));
    console.warn('Backup não restaurado.', erro);
    aviso.mostrar(local.t('backup.erro.restaurar'));
  }
}

/** Uma vez, depois de restaurar (sozinho no celular novo ou pelo menu): "Seus dados de 11/12/2026 foram restaurados". */
function avisarSeRestaurou() {
  const restauradoDe = backupDoApp?.retirarAvisoDeRestauracao();
  if (restauradoDe) aviso.mostrar(local.t('backup.restaurado', { data: local.formatarData(restauradoDe) }));
}

/** Uma vez, para quem já usava o app com o nome antigo. */
async function avisarDoNomeNovo() {
  if (!avisoDoNomeNovo.precisaMostrar()) return;
  await confirmacao.informar({ texto: local.t('nomeNovo.aviso'), rotuloDeOk: local.t('nomeNovo.entendi') });
  avisoDoNomeNovo.marcarComoVisto();
}

/** No app instalado, ao abrir e ao voltar: baixa pacotes novos sozinho ou avisa quando é preciso instalar um APK novo. */
function verificarAtualizacao() {
  const plugin = obterPluginDeAtualizacao();
  if (!plugin) return;
  const faixa = criarFaixaDeAtualizacao(elemento('faixa-atualizacao'), { local });
  const atualizador = criarAtualizador({
    plataforma: criarAtualizacaoNativa(plugin),
    buscarAnuncio: criarBuscaDeAnuncio(ENDERECO_DO_ANUNCIO_DE_ATUALIZACAO),
    versaoEmUso: VERSAO_DO_APP,
    aoPacotePronto: faixa.mostrarPacotePronto,
    aoApkDisponivel: faixa.mostrarApkDisponivel,
  });
  const registrarFalha = (erro) => console.warn('Atualização não verificada; tenta de novo quando a pessoa voltar ao app.', erro);
  atualizador.verificar().catch(registrarFalha);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') atualizador.verificarAoVoltar().catch(registrarFalha);
  });
}

/** Mostra a versão no rodapé da tela principal e no menu. */
function mostrarVersaoDoApp() {
  for (const lugar of document.querySelectorAll('[data-versao-do-app]')) lugar.textContent = `LivreSim ${VERSAO_DO_APP}`;
}

/** Os endereços externos do menu ficam no ambiente, não no HTML. */
function preencherLinksDoMenu() {
  elemento('link-gerenciar-assinatura').href = enderecoDoPortal(ENDERECO_DO_EMISSOR_DE_LICENCAS, licenciamento.codigoDoAparelho());
  elemento('link-termos').href = DOCUMENTOS_LEGAIS.termosDeUso;
  elemento('link-privacidade').href = DOCUMENTOS_LEGAIS.politicaDePrivacidade;
}

function primeiraTela() {
  return preferencias.precisaEscolherModo() ? 'boas-vindas' : 'mes';
}

function emTeste() {
  return estado.diasDeTeste !== undefined;
}

/** Faixa do mês e menu: no teste, o menu oferece assinar; assinando, gerenciar a assinatura. */
function marcarTeste(diasDeTeste) {
  estado.diasDeTeste = diasDeTeste;
  faixaDoTeste.renderizar(diasDeTeste);
  elemento('opcao-assinar').hidden = !emTeste();
  elemento('opcao-gerenciar-assinatura').hidden = emTeste();
}

/** Com assinatura em dia ou no teste grátis, abre o app; senão, fica na tela de assinatura (os dados continuam guardados). */
async function abrirConformeAcesso() {
  const resultado = await acesso.conferir();
  marcarTeste(resultado.diasDeTeste);
  if (resultado.ok) {
    navegacao.liberarEAbrir(primeiraTela());
    if (emTeste()) procurarAssinatura();
    return;
  }
  telaAssinatura.mostrar(resultado);
  navegacao.bloquearEm('assinatura');
}

/** Quem pagou durante o teste sai dele sozinho, sem precisar tocar em "Já assinei". */
async function procurarAssinatura() {
  const resultado = await licenciamento.renovar();
  if (resultado.ok) marcarTeste(undefined);
}

/** O app pode ficar dias aberto em segundo plano: na volta, o teste pode ter andado ou acabado. */
async function revisarTeste() {
  if (!emTeste()) return;
  const resultado = await acesso.conferir();
  if (!resultado.ok) return abrirConformeAcesso();
  marcarTeste(resultado.diasDeTeste);
  if (emTeste()) procurarAssinatura();
}

const bloqueioDoApp = prepararBloqueio();
prepararBotaoVoltar();
mostrarVersaoDoApp();
preencherLinksDoMenu();
aplicarPreferencias(preferencias.obter());
proteger(planosNosMeses.sincronizar)();
abrirConformeAcesso().then(avisarDoNomeNovo);
avisarSeRestaurou();
registrarFuncionamentoOffline();
prepararAvisosNoCelular();
verificarAtualizacao();
atualizarCotacaoDoDolar();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  atualizarCotacaoDoDolar();
  revisarTeste();
});
