// Comparação de textos do jeito que a pessoa digita: sem acento e sem diferença de maiúscula.

/** "Saúde " → "saude": serve para buscar e para comparar nomes. */
export function normalizarParaBusca(texto) {
  return String(texto ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}
