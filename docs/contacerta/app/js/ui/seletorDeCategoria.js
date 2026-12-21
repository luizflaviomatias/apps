import { ehCategoriaConhecida, gruposDeCategorias } from '../dominio/categorias.js';
import { escaparHtml } from './formatacao.js';
import { ICONE } from './icones.js';
import { exemplosDaCategoria, nomeDaCategoria } from './nomesDasCategorias.js';

const SEM_CATEGORIA = '';

/** Sem acento e sem diferença de maiúscula: "saude" acha "Saúde". */
const normalizar = (texto) => texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();

/**
 * Os grupos do cadastro só com as categorias cujo nome ou exemplos contêm o termo buscado.
 * Sem termo, vêm todas. Grupo que fica sem categoria não entra.
 */
export function filtrarGruposDeCategorias(local, termo = '') {
  const procurado = normalizar(termo);
  const combina = (id) => normalizar(`${nomeDaCategoria(local, id)} ${exemplosDaCategoria(local, id)}`).includes(procurado);
  return gruposDeCategorias()
    .map(({ grupo, categorias }) => ({ grupo, categorias: categorias.filter(combina) }))
    .filter(({ categorias }) => categorias.length > 0);
}

/**
 * Lista de categorias em tela cheia, com busca: tocar numa linha escolhe a categoria e fecha a lista.
 * Serve ao novo gasto e à troca de categoria de um gasto que já existe (com o título "Categoria de <gasto>").
 * `escolher(categoriaAtual, { titulo })` devolve uma Promise com `{ categoria }` (`undefined` = sem categoria),
 * ou `undefined` se a pessoa voltar sem escolher.
 */
export function criarSeletorDeCategoria(dialogo, { local }) {
  const campos = {
    titulo: dialogo.querySelector('[data-campo="titulo"]'),
    busca: dialogo.querySelector('[data-campo="busca"]'),
    lista: dialogo.querySelector('[data-campo="lista"]'),
    vazio: dialogo.querySelector('[data-campo="vazio"]'),
  };
  let marcada = SEM_CATEGORIA;
  let resolverAberto = () => {};

  const voltar = dialogo.querySelector('[data-acao="voltar"]');
  voltar.innerHTML = ICONE.anterior;
  voltar.addEventListener('click', () => fechar(undefined));
  dialogo.addEventListener('cancel', () => resolverAberto(undefined));
  campos.busca.addEventListener('input', desenharLista);
  campos.lista.addEventListener('click', (evento) => {
    const opcao = evento.target.closest('[data-categoria]');
    if (!opcao) return;
    fechar({ categoria: opcao.dataset.categoria === SEM_CATEGORIA ? undefined : opcao.dataset.categoria });
  });

  function opcao(valor, nome, exemplos = '') {
    const escolhida = valor === marcada;
    return `
      <li><button type="button" class="seletor__opcao" data-categoria="${escaparHtml(valor)}" aria-current="${escolhida}">
        <span><strong>${escaparHtml(nome)}</strong>${exemplos ? `<small>${escaparHtml(exemplos)}</small>` : ''}</span>
        ${escolhida ? `<span class="seletor__marca" aria-hidden="true">✓</span>` : ''}
      </button></li>`;
  }

  /** "Sem categoria" fica no topo enquanto não há busca: é o jeito de tirar a categoria escolhida. */
  function desenharLista() {
    const termo = campos.busca.value;
    const grupos = filtrarGruposDeCategorias(local, termo);
    const semCategoria = normalizar(termo) === '' ? opcao(SEM_CATEGORIA, local.t('categoria.nenhuma')) : '';
    campos.lista.innerHTML = semCategoria + grupos.map(({ grupo, categorias }) => `
      <li class="grupo-categoria grupo-categoria--${grupo}" aria-hidden="true">
        <strong>${local.t(`grupo.${grupo}`)}</strong><small>${local.t(`grupo.${grupo}.descricao`)}</small>
      </li>
      ${categorias.map((id) => opcao(id, nomeDaCategoria(local, id), exemplosDaCategoria(local, id))).join('')}`).join('');
    campos.vazio.hidden = semCategoria !== '' || grupos.length > 0;
  }

  function fechar(resultado) {
    dialogo.close();
    resolverAberto(resultado);
  }

  function escolher(categoriaAtual, { titulo = local.t('categoria.titulo') } = {}) {
    marcada = ehCategoriaConhecida(categoriaAtual) ? categoriaAtual : SEM_CATEGORIA;
    campos.titulo.textContent = titulo;
    campos.busca.value = '';
    campos.busca.placeholder = local.t('seletor.buscar');
    campos.vazio.textContent = local.t('seletor.nadaEncontrado');
    desenharLista();
    dialogo.showModal();
    campos.lista.querySelector('[aria-current="true"]')?.focus();
    return new Promise((resolver) => { resolverAberto = resolver; });
  }

  return { escolher };
}
