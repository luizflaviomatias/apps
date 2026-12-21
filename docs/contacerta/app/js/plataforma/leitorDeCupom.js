// Câmera, QR Code e texto da foto do cupom. Adaptador dos plugins nativos: o resto do app só conhece
// `escanear()` e `fotografar()`, que devolvem `{ qr?, texto? }` (ou `undefined` se a pessoa desistir).
// - APK 3.19.0 em diante: leitor de QR do Google (ML Kit, no aparelho) e leitura do texto da foto (ML Kit).
// - Navegador, iPhone (PWA) e APKs antigos: só a foto, com o QR decifrado pelo jsQR (sem leitura de texto).
const FORMATOS_LIDOS = Object.freeze(['QR_CODE', 'CODE_128']);
/** Tamanhos (maior lado, em pixels) tentados no QR da foto: cupom de longe, de perto e foto grande. */
const LADOS_TENTADOS_NO_QR = Object.freeze([1600, 1000, 2400]);
const LADO_DA_FOTO_PARA_O_TEXTO = 2000;
const QUALIDADE_DO_JPEG = 0.9;
const ENDERECO_DO_JSQR = './js/terceiros/jsQR.js';

/** O módulo do leitor do Google ainda está sendo baixado pelo Android: dá para tentar de novo em instantes. */
export class ErroLeitorSendoPreparado extends Error {
  constructor() {
    super('O leitor de QR Code do Google ainda está sendo instalado no aparelho');
    this.name = 'ErroLeitorSendoPreparado';
  }
}

/** Plugins que o APK instalado tem (os antigos não têm os do cupom); no navegador, nenhum. */
export function obterPluginsDoCupom() {
  const capacitor = window.Capacitor;
  if (!capacitor?.isNativePlatform?.()) return {};
  const disponivel = (nome) => (capacitor.isPluginAvailable?.(nome) ? capacitor.Plugins?.[nome] : undefined);
  return {
    leitorDeQr: disponivel('BarcodeScanner'),
    leitorDeTexto: disponivel('CapacitorPluginMlKitTextRecognition'),
    http: disponivel('CapacitorHttp'),
  };
}

/**
 * @param {{ leitorDeQr?: object, leitorDeTexto?: object, tirarFoto: () => Promise<Blob|undefined>,
 *           escolherFoto: () => Promise<Blob|undefined>, carregarJsQr?: () => Promise<Function> }} dependencias
 */
export function criarLeitorDeCupom({ leitorDeQr, leitorDeTexto, tirarFoto, escolherFoto, carregarJsQr = criarCarregadorDoJsQr() }) {
  async function escanear() {
    const { available: instalado } = await leitorDeQr.isGoogleBarcodeScannerModuleAvailable();
    if (!instalado) {
      await leitorDeQr.installGoogleBarcodeScannerModule();
      throw new ErroLeitorSendoPreparado();
    }
    try {
      const { barcodes: codigos } = await leitorDeQr.scan({ formats: FORMATOS_LIDOS });
      const lido = codigos?.[0]?.rawValue;
      return lido ? { qr: lido } : undefined;
    } catch (erro) {
      if (/cancel/i.test(String(erro?.message))) return undefined;
      throw erro;
    }
  }

  /** Lê o QR e o texto da mesma foto; o que não der para ler fica de fora (quem chama decide o que basta). */
  async function lerFoto(obterFoto) {
    const foto = await obterFoto();
    if (!foto) return undefined;
    const [qr, texto] = await Promise.all([
      lerQrDaFoto(foto, carregarJsQr).catch((erro) => avisarFalha('QR da foto', erro)),
      leitorDeTexto ? lerTextoDaFoto(foto, leitorDeTexto).catch((erro) => avisarFalha('texto da foto', erro)) : undefined,
    ]);
    return { qr, texto };
  }

  return {
    podeEscanear: Boolean(leitorDeQr),
    escanear,
    tirarFoto: () => lerFoto(tirarFoto),
    escolherFoto: () => lerFoto(escolherFoto),
  };
}

function avisarFalha(oQue, erro) {
  console.warn(`Não deu para ler o ${oQue} do cupom.`, erro);
  return undefined;
}

async function lerQrDaFoto(foto, carregarJsQr) {
  const jsQR = await carregarJsQr();
  for (const lado of LADOS_TENTADOS_NO_QR) {
    const tela = await desenharFoto(foto, lado);
    const pixels = tela.getContext('2d').getImageData(0, 0, tela.width, tela.height);
    const achado = jsQR(pixels.data, tela.width, tela.height, { inversionAttempts: 'attemptBoth' });
    if (achado?.data) return achado.data;
  }
  return undefined;
}

async function lerTextoDaFoto(foto, leitorDeTexto) {
  const tela = await desenharFoto(foto, LADO_DA_FOTO_PARA_O_TEXTO);
  const base64Image = tela.toDataURL('image/jpeg', QUALIDADE_DO_JPEG).split(',')[1];
  const { text: texto } = await leitorDeTexto.detectText({ base64Image });
  return texto;
}

/** A foto do celular (12 MP ou mais) reduzida: QR e texto continuam legíveis e a memória agradece. */
async function desenharFoto(foto, ladoMaximo) {
  const imagem = await createImageBitmap(foto);
  const escala = Math.min(1, ladoMaximo / Math.max(imagem.width, imagem.height));
  const tela = document.createElement('canvas');
  tela.width = Math.round(imagem.width * escala);
  tela.height = Math.round(imagem.height * escala);
  tela.getContext('2d').drawImage(imagem, 0, 0, tela.width, tela.height);
  imagem.close?.();
  return tela;
}

/** O jsQR (Apache-2.0) só é carregado na primeira foto: quem não lê cupom não paga os 250 KB. */
export function criarCarregadorDoJsQr(endereco = ENDERECO_DO_JSQR) {
  let carregando;
  return () => {
    carregando ??= new Promise((resolver, rejeitar) => {
      if (window.jsQR) return resolver(window.jsQR);
      const script = document.createElement('script');
      script.src = endereco;
      script.onload = () => resolver(window.jsQR);
      script.onerror = () => {
        carregando = undefined;
        rejeitar(new Error(`Não deu para carregar ${endereco}`));
      };
      return document.head.append(script);
    });
    return carregando;
  };
}

/**
 * Abre a câmera (ou a galeria) por um `<input type="file">`: funciona no app, no navegador e no iPhone.
 * @param {HTMLInputElement} entrada
 * @returns {() => Promise<File|undefined>}
 */
export function criarSeletorDeFoto(entrada) {
  return () => new Promise((resolver) => {
    const terminar = (foto) => {
      entrada.removeEventListener('change', aoEscolher);
      entrada.removeEventListener('cancel', aoDesistir);
      resolver(foto);
    };
    const aoEscolher = () => terminar(entrada.files?.[0]);
    const aoDesistir = () => terminar(undefined);
    entrada.value = '';
    entrada.addEventListener('change', aoEscolher);
    entrada.addEventListener('cancel', aoDesistir);
    entrada.click();
  });
}

/** HTTP nativo (CapacitorHttp): não esbarra no CORS das SEFAZ, que não liberam o acesso pelo navegador. */
export function criarBuscasNativas(http, tempoLimiteMs) {
  async function buscar(endereco, tipoDaResposta) {
    const resposta = await http.request({
      url: endereco, method: 'GET', responseType: tipoDaResposta, connectTimeout: tempoLimiteMs, readTimeout: tempoLimiteMs,
    });
    if (resposta.status < 200 || resposta.status >= 300) throw new Error(`HTTP ${resposta.status} em ${endereco}`);
    return resposta.data;
  }
  return {
    buscarJson: async (endereco) => {
      const dados = await buscar(endereco, 'json');
      return typeof dados === 'string' ? JSON.parse(dados) : dados;
    },
    buscarTexto: async (endereco) => String(await buscar(endereco, 'text')),
  };
}
