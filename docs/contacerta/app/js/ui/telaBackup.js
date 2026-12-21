/**
 * Tela Backup (menu ☰ → Backup): data do último backup no aparelho e as ações de fazer agora, exportar,
 * restaurar de arquivo e abrir o backup do Android. As ações vêm de fora; a tela só desenha e avisa.
 * @param {HTMLElement} container
 * @param {{ local: object, podeExportar: boolean, podeAbrirConfiguracoes: boolean,
 *           aoFazerBackup: () => void, aoExportar: () => void, aoRestaurar: (texto: string) => void,
 *           aoAbrirConfiguracoes: () => void }} opcoes
 */
export function criarTelaBackup(container, {
  local, podeExportar, podeAbrirConfiguracoes, aoFazerBackup, aoExportar, aoRestaurar, aoAbrirConfiguracoes,
}) {
  const acoes = {
    'fazer-backup': aoFazerBackup,
    exportar: aoExportar,
    restaurar: () => container.querySelector('[data-campo="arquivo"]').click(),
    configuracoes: aoAbrirConfiguracoes,
  };

  container.addEventListener('click', (evento) => {
    const botao = evento.target.closest('[data-acao]');
    if (botao) acoes[botao.dataset.acao]?.();
  });
  container.addEventListener('change', async (evento) => {
    const campo = evento.target;
    if (!campo.matches('[data-campo="arquivo"]')) return;
    const [arquivo] = campo.files;
    campo.value = '';
    if (arquivo) aoRestaurar(await arquivo.text());
  });

  /** @param {{ ultimoBackup?: string }} situacao `ultimoBackup` em ISO 8601 */
  function renderizar({ ultimoBackup }) {
    const { t } = local;
    container.innerHTML = `
      <section class="cartao tela-backup">
        <h2 class="tela-backup__titulo">${t('backup.titulo')}</h2>
        <p class="tela-backup__texto">${t('backup.explicacao')}</p>
        <p class="tela-backup__ultimo" data-campo="ultimo-backup">${descreverUltimoBackup(ultimoBackup, local)}</p>
        <div class="tela-backup__acoes">
          <button type="button" class="botao-primario" data-acao="fazer-backup">${t('backup.fazerAgora')}</button>
          ${podeExportar ? `<button type="button" class="botao-secundario" data-acao="exportar">${t('backup.exportar')}</button>` : ''}
          <button type="button" class="botao-secundario" data-acao="restaurar">${t('backup.restaurar')}</button>
          ${podeAbrirConfiguracoes ? `<button type="button" class="botao-secundario" data-acao="configuracoes">${t('backup.configuracoes')}</button>` : ''}
          <input type="file" accept="application/json,.json" data-campo="arquivo" hidden>
        </div>
        <p class="tela-backup__aviso">${t('backup.avisoGoogle')}</p>
        <p class="tela-backup__aviso">${t('backup.avisoExportar')}</p>
      </section>`;
  }

  return { renderizar };
}

function descreverUltimoBackup(ultimoBackup, local) {
  if (!ultimoBackup) return local.t('backup.nenhum');
  const momento = new Date(ultimoBackup);
  const horario = `${String(momento.getHours()).padStart(2, '0')}:${String(momento.getMinutes()).padStart(2, '0')}`;
  return local.t('backup.ultimo', { data: local.formatarData(ultimoBackup), hora: local.formatarHorario(horario) });
}
