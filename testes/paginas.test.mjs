// As landing pages são escritas à mão: aqui se garante que nenhum link interno, arquivo ou preço se perdeu numa edição.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const DOCS = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs');
const PAGINAS = [
  'da-o-papo/index.html', 'da-o-papo/documentacao/index.html', 'livresim/index.html',
  'termos/da-o-papo/index.html', 'privacidade/da-o-papo/index.html',
  'termos/index.html', 'privacidade/index.html',
  'termos/obracertapro/index.html', 'privacidade/obracertapro/index.html',
];
const PRECO_POR_PAGINA = { 'da-o-papo/index.html': /Grátis/, 'livresim/index.html': /R\$ 3,99 por mês/ };

const ler = (caminho) => readFileSync(caminho, 'utf8');
const enderecosDe = (html) => [...html.matchAll(/\s(?:href|src|poster|data-versao)="([^"]+)"/g)].map(([, endereco]) => endereco);
const ehExterno = (endereco) => /^[a-z]+:/i.test(endereco);
const temId = (html, id) => html.includes(`id="${id}"`);

function arquivoDe(pagina, caminho) {
  if (caminho === '') return pagina;
  const alvo = resolve(dirname(pagina), caminho);
  return existsSync(alvo) && statSync(alvo).isDirectory() ? join(alvo, 'index.html') : alvo;
}

function linksQuebrados(pagina) {
  return enderecosDe(ler(pagina)).filter((endereco) => {
    if (ehExterno(endereco) || endereco === '#') return false;
    const [caminho, ancora] = endereco.split('#');
    const arquivo = arquivoDe(pagina, caminho);
    if (!existsSync(arquivo)) return true;
    return Boolean(ancora) && !temId(ler(arquivo), ancora);
  });
}

for (const pagina of PAGINAS) {
  test(`${pagina}: todo link interno leva a algum lugar`, () => {
    assert.deepEqual(linksQuebrados(join(DOCS, pagina)), []);
  });
}

for (const [pagina, preco] of Object.entries(PRECO_POR_PAGINA)) {
  test(`${pagina}: o preço aparece antes da primeira seção depois da abertura`, () => {
    const html = ler(join(DOCS, pagina));
    const abertura = html.slice(html.indexOf('<h1'), html.indexOf('<h2'));
    assert.match(abertura, preco);
  });
}
