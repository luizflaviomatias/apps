// Download do APK nas landing pages. O versao.json (escrito pelo motor) diz qual é a versão publicada:
//   [data-baixar-android]        links que passam a apontar para o APK
//   [data-detalhe-android]       recebe "Versão 1.2.3 · 9,2 MB"
//   [data-passos-do-download]    <dialog> com os passos da instalação, aberto ao tocar em baixar;
//                                o data-versao dele é o caminho do versao.json
// Sem internet ou se a leitura falhar, os links continuam levando à lista de versões e o diálogo não abre.
const BYTES_POR_MB = 1024 * 1024;

async function lerApkPublicado(caminho) {
  try {
    const resposta = await fetch(caminho, { cache: 'no-cache' });
    if (!resposta.ok) return undefined;
    const { android } = await resposta.json();
    return android;
  } catch {
    return undefined;
  }
}

function descrever({ versao, tamanho }) {
  const megabytes = (tamanho / BYTES_POR_MB).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  return `Versão ${versao} · ${megabytes} MB`;
}

function ligarDownload(apk, passos) {
  for (const link of document.querySelectorAll('[data-baixar-android]')) {
    link.href = apk.url;
    link.addEventListener('click', () => passos.showModal());
  }
  for (const detalhe of document.querySelectorAll('[data-detalhe-android]')) detalhe.textContent = descrever(apk);
}

const passos = document.querySelector('[data-passos-do-download]');
const apk = await lerApkPublicado(passos.dataset.versao);
if (apk) ligarDownload(apk, passos);
