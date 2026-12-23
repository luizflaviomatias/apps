// Roteiro do tutorial do LivreSim (antes ContaCerta): três perguntas do começo, saldo, gastos, contas a pagar, planos,
// relatórios e valores escondidos (pt-BR). Usa o app servido em ENDERECO, com valores de exemplo.
// O app abre no teste grátis, então a gravação não precisa de licença.
const ENDERECO = process.env.LIVRESIM_URL ?? 'http://localhost:5174/';
/** Dia fixo, no começo do ano: a gravação sai igual em qualquer data, sem contas atrasadas. */
const DIA_DA_GRAVACAO = new Date('2027-01-05T10:00:00-03:00');

export const NOME = 'contacerta-tutorial';
export const TEMA = { fundo: '#0f766e', texto: '#ffffff', destaque: '#fbbf24' };
export const POSTER_NO_SEGUNDO = 1.2;
/** Como a narração deve ler o que a legenda escreve. */
export const PRONUNCIA = [['LivreSim', 'Livre Sim']];

const CONTAS_DO_EXEMPLO = [
  ['Moradia / Condomínio / Aluguel', '900,00'],
  ['Internet Banda Larga', '99,90'],
  ['Supermercado Mensal', '640,00'],
];

const marca = (titulo) => `<img src="/icones/livresim-icone.svg" alt="" width="88" height="88"
  style="display:block;margin:0 auto 18px;border-radius:22px;box-shadow:0 6px 18px rgb(0 0 0 / .25)">${titulo}`;

/** O tutorial roda só com o servidor local: nada de cotação, licença ou atualização de verdade. */
async function abrirSemInternet(pagina) {
  const { origin } = new URL(ENDERECO);
  await pagina.route((endereco) => endereco.origin !== origin, (rota) => rota.abort());
  await pagina.clock.setFixedTime(DIA_DA_GRAVACAO);
  await pagina.goto(ENDERECO);
}

export async function roteiro(g) {
  const p = g.pagina;
  const barra = (nome) => p.locator('#barra-inferior').getByRole('button', { name: nome, exact: true });
  const campoDaPergunta = (nome) => p.locator('.boas-vindas__valores label').filter({ hasText: nome }).locator('input');
  const linha = (nome) => p.locator('.lancamento').filter({ has: p.locator(`.campo-descricao[value="${nome}"]`) });
  const formulario = p.locator('#dialogo-lancamento');
  const abrirNoMenu = async (tela) => {
    await g.tocar(barra('Mais'), { depois: 700 });
    await g.tocar(p.locator(`#menu-lateral [data-tela="${tela}"]`), { depois: 1200 });
  };

  await abrirSemInternet(p);
  await p.locator('[data-modo="mensal"]').waitFor();
  await g.comecar();

  await g.cartela({ titulo: marca('LivreSim'), texto: 'Dinheiro em ordem, cabeça livre', ms: 1000,
    fala: 'Olá! Este é o LivreSim, o app que ajuda você a pôr o dinheiro do mês em ordem.' });

  g.capitulo('Comece em três perguntas');
  await g.legenda('Instalou, abriu, usou. São 7 dias grátis, sem cartão e sem cadastro.');
  await g.pausa(2500);
  await g.legenda('Primeiro, escolha como você controla o dinheiro: por mês ou por quinzena.');
  await g.pausa(1800);
  await g.tocar(p.locator('[data-modo="mensal"]'), { depois: 900 });
  await g.legenda('Depois, diga quanto entra todo mês.');
  await g.digitar(p.locator('.boas-vindas__valores input').first(), '3.000,00');
  await g.tocar(p.locator('.boas-vindas__valores .botao-primario'));
  await g.legenda('E as contas que se repetem: aluguel, internet, mercado. O que você não tem, deixe em branco.');
  for (const [nome, valor] of CONTAS_DO_EXEMPLO) await g.digitar(campoDaPergunta(nome), valor, { depois: 300 });
  await g.tocar(p.locator('.boas-vindas__valores .botao-primario'), { depois: 1200 });

  g.capitulo('Veja quanto sobra');
  await g.legenda('Pronto: o saldo do mês fica no topo, com o que você recebeu, gastou e guardou.');
  await g.pausa(3000);
  await g.legenda('Os próximos meses já vêm preenchidos. Use as setas para passar de um mês para o outro.');
  await g.tocar(p.locator('#seletor-mes button').last(), { depois: 1300 });
  await g.tocar(p.locator('#seletor-mes button').first(), { depois: 900 });

  g.capitulo('Anote um gasto');
  await g.legenda('Gastou? Toque no botão amarelo, em qualquer tela.');
  await g.tocar(barra('Novo gasto'), { depois: 900 });
  await g.legenda('Diga o que foi, o valor e a categoria. A data de hoje já vem preenchida.');
  await g.digitar(formulario.locator('[name="descricao"]'), 'Pizza em família', { depois: 250 });
  await g.digitar(formulario.locator('[name="valor"]'), '85,40', { depois: 250 });
  await g.tocar(formulario.locator('[data-campo="escolher-categoria"]'), { depois: 900 });
  await g.tocar(p.locator('#seletor-categoria').getByRole('button', { name: /Comer fora/ }).first(), { depois: 700 });
  await g.legenda('Comprou parcelado ou é conta fixa? Isso fica em parcelas, repetição e fonte.');
  await g.mostrar(formulario.locator('summary'));
  await g.pausa(1800);
  await g.tocar(formulario.locator('[value="salvar"]'), { depois: 1000 });

  g.capitulo('Pague, corrija e desfaça');
  await g.legenda('Pagou uma conta? Marque a caixinha ao lado dela.');
  await g.tocar(linha('Internet Banda Larga').locator('.campo-pago'), { depois: 1200 });
  await g.legenda('Mudou alguma coisa? Toque no lápis para corrigir tudo, até o dia.');
  await g.tocar(linha('Supermercado Mensal').locator('[data-acao="editar"]'), { depois: 900 });
  await g.digitar(formulario.locator('[name="valor"]'), '700,00', { depois: 300 });
  await g.legenda('A mudança pode valer só para este mês, ou para este e os próximos.');
  await g.tocar(formulario.locator('[name="alcance"][value="proximos"]'), { depois: 900 });
  await g.tocar(formulario.locator('[value="salvar"]'), { depois: 1000 });
  await g.legenda('Apagou sem querer? É só tocar em Desfazer.');
  await g.tocar(linha('Pizza em família').locator('[data-acao="excluir"]'), { depois: 800 });
  await g.tocar(p.locator('#dialogo-confirmacao [value="confirmar"]'), { depois: 1200 });
  await g.tocar(p.locator('.aviso__botao'), { depois: 1200 });

  g.capitulo('Contas a pagar');
  await g.legenda('Em Contas, veja o que já foi pago, o que falta e o que vence primeiro.');
  await g.tocar(barra('Contas'), { depois: 3000 });

  g.capitulo('Faça planos');
  await g.legenda('Em Planos ficam a reserva, as dívidas, os objetivos e o teto de cada tipo de gasto.');
  await g.tocar(barra('Planos'), { depois: 3000 });

  g.capitulo('Entenda para onde vai o dinheiro');
  await g.legenda('Em Mais ficam os relatórios. O gráfico mostra para onde foi o dinheiro do mês.');
  await abrirNoMenu('grafico');
  await g.pausa(2200);
  await g.legenda('E o resumo do ano junta os totais de todos os meses.');
  await abrirNoMenu('anual');
  await g.pausa(1800);

  g.capitulo('Esconda os valores');
  await g.legenda('Tem gente perto? Toque no olho e os valores somem. Toque de novo para mostrar.');
  await g.tocar(barra('Mês'), { depois: 700 });
  await g.tocar(p.locator('#botao-valores'), { depois: 1700 });
  await g.tocar(p.locator('#botao-valores'), { depois: 900 });
  await g.semLegenda();

  g.capitulo('Pronto!');
  await g.cartela({
    titulo: marca('Pronto!'),
    texto: 'Experimente 7 dias grátis.<br><br>luizflaviomatias.github.io/apps/livresim',
    fala: 'Pronto! Seus dados ficam no seu celular, e o app funciona até sem internet. Experimente por 7 dias, grátis.',
    ms: 1500,
  });
}
