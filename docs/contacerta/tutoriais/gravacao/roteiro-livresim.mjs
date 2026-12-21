// Roteiro do tutorial do LivreSim (antes ContaCerta): escolha do controle, lançamentos, contas pagas, cópia para os
// meses seguintes, relatórios e valores escondidos (pt-BR). Usa o app servido em ENDERECO, com valores de exemplo.
//
// O app para na tela de assinatura. Para gravar, PREPARO_DA_GRAVACAO aponta para um módulo FORA do repositório que
// exporta preparar(contexto) e deixa uma licença valendo só no navegador da gravação. Ele nunca vai para o Git.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ENDERECO = process.env.LIVRESIM_URL ?? 'http://localhost:5174/';
/** Data fixa no navegador, para o vídeo sair igual a cada gravação (novembro, com dezembro ainda por vir). */
const HOJE_NA_GRAVACAO = new Date('2026-11-23T10:00:00-03:00');

export const NOME = 'contacerta-tutorial';
export const TEMA = { fundo: '#0F766E', texto: '#FFFFFF', destaque: '#FBBF24' };
export const POSTER_NO_SEGUNDO = 1.2;
/** Como a narração deve ler o que a legenda escreve. */
export const PRONUNCIA = [['LivreSim', 'Livre Sim']];

const marca = (titulo) => `<img src="/icones/livresim-icone.svg" alt="" width="88" height="88"
  style="display:block;margin:0 auto 18px;border-radius:22px;box-shadow:0 6px 18px rgb(0 0 0 / .25)">${titulo}`;

async function prepararNavegador(contexto) {
  // Nada sai do computador: só o servidor local responde (sem cotação do dólar, anúncio ou emissor de licenças).
  const local = new URL(ENDERECO).origin;
  await contexto.route((url) => url.origin !== local, (rota) => rota.abort());
  await contexto.clock.setFixedTime(HOJE_NA_GRAVACAO);
  const preparo = process.env.PREPARO_DA_GRAVACAO;
  if (preparo) await (await import(pathToFileURL(resolve(preparo)).href)).preparar(contexto);
}

export async function roteiro(g) {
  const p = g.pagina;
  const valorDe = (descricao) => p.getByRole('textbox', { name: `Valor de ${descricao}`, exact: true });
  const pago = (descricao) => p.getByRole('checkbox', { name: `${descricao} pago`, exact: true });
  const opcaoDoMenu = (tela) => p.locator(`#menu-lateral [data-tela="${tela}"]`);
  const abrirMenu = () => g.tocar(p.locator('#botao-menu'), { depois: 1100 });

  await prepararNavegador(g.contexto);
  await p.goto(ENDERECO);
  const boasVindas = p.locator('#tela-boas-vindas');
  await boasVindas.getByText('Por mês', { exact: true }).waitFor();
  await g.comecar();

  await g.cartela({ titulo: marca('LivreSim'), texto: 'Tutorial: seu orçamento do mês, do primeiro lançamento aos relatórios', ms: 900,
    fala: 'Olá! Neste tutorial, você vai ver como usar o LivreSim, do primeiro lançamento aos relatórios.' });

  g.capitulo('Escolha como controlar');
  await g.legenda('Na primeira vez, escolha como você controla o dinheiro: por mês ou por quinzena.');
  await g.pausa(2600);
  await g.tocar(boasVindas.getByText('Por mês', { exact: true }), { depois: 1400 });
  await g.legenda('O app já vem com os gastos mais comuns. É só preencher os valores.');
  await g.mostrar(p.getByRole('heading', { name: 'Mês inteiro' }));
  await g.pausa(1500);

  g.capitulo('Anote o que entra e as contas');
  await g.legenda('Toque no valor e digite. Primeiro, o salário do mês.');
  await g.digitar(valorDe('Salário (5º dia útil)'), '5000', { depois: 400 });
  await g.legenda('Depois, os gastos: aluguel, internet, mercado…');
  await g.digitar(valorDe('Moradia / Condomínio / Aluguel'), '1500', { depois: 300 });
  await g.digitar(valorDe('Internet Banda Larga'), '120', { depois: 300 });
  await g.digitar(valorDe('Supermercado Mensal'), '900', { depois: 300 });
  await g.legenda('Para um gasto que não está na lista, toque no + de Gastos.');
  await g.tocar(p.getByRole('button', { name: 'Incluir gasto' }), { depois: 1200 });
  await g.legenda('Dê um nome, o valor, o dia e a categoria.');
  const dialogo = p.locator('#dialogo-lancamento');
  await g.digitar(dialogo.locator('input[name="descricao"]'), 'Presente de aniversário', { depois: 300 });
  await g.digitar(dialogo.locator('input[name="valor"]'), '150', { depois: 300 });
  await g.digitar(dialogo.locator('input[name="dia"]'), '20', { depois: 500 });
  await g.tocar(dialogo.getByRole('radio', { name: /Compras pessoais/ }), { depois: 900 });
  await g.tocar(dialogo.getByRole('button', { name: 'Salvar' }), { depois: 1400 });

  g.capitulo('Marque o que já foi pago');
  await g.legenda('Pagou uma conta? Marque a caixinha ao lado dela.');
  await g.tocar(pago('Moradia / Condomínio / Aluguel'), { depois: 700 });
  await g.tocar(pago('Internet Banda Larga'), { depois: 700 });
  await g.legenda('No fim da tela, o resumo mostra o que entrou, o que saiu e o saldo do mês.');
  await g.mostrar(p.locator('.resumo-mes'));
  await g.pausa(1800);

  g.capitulo('Copie para os próximos meses');
  await g.legenda('Os gastos se repetem? Copie este mês para os meses seguintes.');
  await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  await g.pausa(900);
  await g.tocar(p.locator('#botao-copiar-mes'), { depois: 1200 });
  await g.legenda('O mês seguinte já vem marcado. Marque outros, se quiser, e toque em Copiar.');
  const copia = p.locator('#dialogo-copia');
  await g.tocar(copia.getByText('Janeiro de 2027', { exact: true }), { depois: 500 });
  await g.tocar(copia.getByText('Fevereiro de 2027', { exact: true }), { depois: 800 });
  await g.tocar(copia.getByRole('button', { name: 'Copiar' }), { depois: 2200 });

  g.capitulo('Veja os relatórios');
  await g.legenda('No menu ficam os relatórios.');
  await abrirMenu();
  await g.pausa(600);
  await g.tocar(opcaoDoMenu('contas'), { depois: 900 });
  await g.legenda('Contas a pagar: o que já foi pago e o que ainda falta.');
  await g.pausa(2200);
  await abrirMenu();
  await g.tocar(opcaoDoMenu('grafico'), { depois: 900 });
  await g.legenda('Gráfico de gastos: para onde foi o dinheiro do mês.');
  await g.pausa(2400);
  await abrirMenu();
  await g.tocar(opcaoDoMenu('anual'), { depois: 900 });
  await g.legenda('Resumo do ano: os totais de todos os meses.');
  await g.pausa(2000);

  g.capitulo('Esconda os valores');
  await g.legenda('Em público, toque no olho para esconder os valores. Toque de novo para mostrar.');
  await g.tocar(p.locator('#botao-valores'), { depois: 2000 });
  await g.tocar(p.locator('#botao-valores'), { depois: 800 });

  g.capitulo('Pronto!');
  await g.cartela({ titulo: marca('Pronto!'),
    texto: 'Seus dados ficam no seu aparelho e o app funciona sem internet.<br><br>luizflaviomatias.github.io/apps/livresim', ms: 900,
    fala: 'Pronto! Seus dados ficam no seu aparelho e o app funciona até sem internet.' });
}
