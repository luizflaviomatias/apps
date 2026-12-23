// Deixa o app abrir sem internet. Ao publicar uma nova versão, troque VERSAO_DO_CACHE.
const VERSAO_DO_CACHE = 'contacerta-v36';
const ARQUIVOS_DO_APP = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './js/inicio.js',
  './js/app.js',
  './js/backupDoApp.js',
  './js/dominio/backup.js',
  './js/plataforma/arquivosDeBackup.js',
  './js/ui/telaBackup.js',
  './js/atualizador.js',
  './js/bloqueioDoApp.js',
  './js/agendadorDeAvisos.js',
  './js/plataforma/notificacoesNativas.js',
  './js/dominio/agendaDeVencimentos.js',
  './js/ui/conviteDeAvisos.js',
  './js/plataforma/atualizacaoNativa.js',
  './js/plataforma/avisoDeVersaoNativo.js',
  './js/plataforma/bloqueioNativo.js',
  './js/dominio/atualizacao.js',
  './js/dominio/licenca.js',
  './js/licenciamento.js',
  './js/ui/telaAssinatura.js',
  './js/ui/faixaDeAtualizacao.js',
  './js/versao.js',
  './js/dominio/versoes.js',
  './js/acoesDoMes.js',
  './js/acoesDasTarefas.js',
  './js/acoesDoPlanejamento.js',
  './js/planosNosMeses.js',
  './js/acoesDasCategorias.js',
  './js/acoesDoCupom.js',
  './js/dominio/textoParaBusca.js',
  './js/dominio/cnpj.js',
  './js/dominio/chaveDeAcesso.js',
  './js/dominio/qrDoCupom.js',
  './js/dominio/textoDoCupom.js',
  './js/dominio/ramoDaLoja.js',
  './js/dominio/categoriaDaLoja.js',
  './js/dominio/leituraDoCupom.js',
  './js/dados/repositorioLojas.js',
  './js/dados/consultasDoCupom.js',
  './js/plataforma/leitorDeCupom.js',
  './js/ui/dialogoOrigemDoCupom.js',
  './js/ui/dialogoConferirCupom.js',
  './js/terceiros/jsQR.js',
  './js/dados/repositorioCategorias.js',
  './js/ui/telaCategorias.js',
  './js/ui/nomesDasCategorias.js',
  './js/dominio/planejamento.js',
  './js/dominio/lancamentosDoPlano.js',
  './js/dominio/inflacao.js',
  './js/dados/repositorioPlanejamento.js',
  './js/ui/telaPlanejamento.js',
  './js/ui/faixaDeTetos.js',
  './js/ui/regra503020.js',
  './js/dominio/tarefas.js',
  './js/dados/repositorioTarefas.js',
  './js/ui/painelTarefas.js',
  './js/dominio/cotacaoDoDolar.js',
  './js/dados/cotacaoDoDolar.js',
  './js/ui/faixaDoDolar.js',
  './js/ambiente.js',
  './js/navegacao.js',
  './js/tratamentoDeErros.js',
  './js/dominio/dinheiro.js',
  './js/dominio/orcamento.js',
  './js/dominio/contasAPagar.js',
  './js/dominio/comparacaoDeMeses.js',
  './js/dados/modeloPlanilha.js',
  './js/dados/repositorioOrcamento.js',
  './js/ui/seletorDeMes.js',
  './js/ui/seletorDeIdioma.js',
  './js/ui/telaBoasVindas.js',
  './js/ui/telaDeBloqueio.js',
  './js/ui/dialogoCopia.js',
  './js/ui/dialogoConfirmacao.js',
  './js/ui/seletorDeModo.js',
  './js/ui/botaoDeValores.js',
  './js/dominio/categorias.js',
  './js/dominio/gastosPorCategoria.js',
  './js/dominio/evolucaoDeGastos.js',
  './js/ui/painelGraficoDeGastos.js',
  './js/ui/painelEvolucao.js',
  './js/ui/gastosPorGrupo.js',
  './js/ui/diferenca.js',
  './js/ui/faixaDeVencimentos.js',
  './js/dados/avisoDispensado.js',
  './js/dados/avisoDoNomeNovo.js',
  './js/ui/aviso.js',
  './js/ui/dialogoLancamento.js',
  './js/ui/seletorDeCategoria.js',
  './js/ui/formatacao.js',
  './js/ui/gradeDoMes.js',
  './js/ui/icones.js',
  './js/ui/painelAnual.js',
  './js/ui/painelContasAPagar.js',
  './js/ui/painelComparacao.js',
  './js/i18n/localizacao.js',
  './js/i18n/textos/pt-BR.js',
  './js/i18n/textos/es-ES.js',
  './js/i18n/textos/en-US.js',
  './js/dados/preferencias.js',
  './js/ui/cabecalhoDePeriodo.js',
  './js/ui/menuLateral.js',
  './icones/icone-180.png',
  './icones/icone-192.png',
  './icones/icone-512.png',
  './icones/livresim-icone.svg',
  './css/fontes/plus-jakarta-sans.woff2',
  './css/fontes/inter.woff2',
];

self.addEventListener('install', (evento) => {
  evento.waitUntil(caches.open(VERSAO_DO_CACHE).then((cache) => cache.addAll(ARQUIVOS_DO_APP)));
  self.skipWaiting();
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((chaves) => Promise.all(chaves.filter((chave) => chave !== VERSAO_DO_CACHE).map((chave) => caches.delete(chave))))
      .then(() => self.clients.claim()),
  );
});

// Rede primeiro (para pegar atualizações); sem rede, usa o cache.
self.addEventListener('fetch', (evento) => {
  if (evento.request.method !== 'GET') return;
  evento.respondWith(
    fetch(evento.request)
      .then((resposta) => {
        const copia = resposta.clone();
        caches.open(VERSAO_DO_CACHE).then((cache) => cache.put(evento.request, copia));
        return resposta;
      })
      .catch(() => caches.match(evento.request)),
  );
});
