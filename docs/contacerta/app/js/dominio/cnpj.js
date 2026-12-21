// CNPJ da loja: conferência dos dígitos verificadores e formatação.
// Aceita o CNPJ alfanumérico (letras nas 12 primeiras posições, valor de cada caractere = código ASCII − 48).

const TAMANHO_DO_CNPJ = 14;
const FORMATO_DO_CNPJ = /^[0-9A-Z]{12}\d{2}$/;
const PESOS_DO_PRIMEIRO_DIGITO = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
const PESOS_DO_SEGUNDO_DIGITO = [6, ...PESOS_DO_PRIMEIRO_DIGITO];
const CODIGO_DO_ZERO = 48;

/** "12.345.678/0001-90" → "12345678000190"; letras viram maiúsculas. Não confere os dígitos. */
export function limparCnpj(texto) {
  return String(texto ?? '').toUpperCase().replace(/[^0-9A-Z]/g, '');
}

export function ehCnpjValido(texto) {
  const cnpj = limparCnpj(texto);
  if (cnpj.length !== TAMANHO_DO_CNPJ || !FORMATO_DO_CNPJ.test(cnpj) || /^(.)\1+$/.test(cnpj)) return false;
  const primeiro = digitoVerificador(cnpj.slice(0, 12), PESOS_DO_PRIMEIRO_DIGITO);
  const segundo = digitoVerificador(cnpj.slice(0, 12) + primeiro, PESOS_DO_SEGUNDO_DIGITO);
  return cnpj.endsWith(`${primeiro}${segundo}`);
}

function digitoVerificador(base, pesos) {
  const soma = [...base].reduce((total, caractere, posicao) => total + (caractere.charCodeAt(0) - CODIGO_DO_ZERO) * pesos[posicao], 0);
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

/** "12345678000190" → "12.345.678/0001-90". */
export function formatarCnpj(cnpj) {
  const limpo = limparCnpj(cnpj);
  return `${limpo.slice(0, 2)}.${limpo.slice(2, 5)}.${limpo.slice(5, 8)}/${limpo.slice(8, 12)}-${limpo.slice(12)}`;
}
