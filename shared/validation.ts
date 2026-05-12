/**
 * Valida se a soma dos valores das consultas é igual ao valor total do pagamento.
 * Tolerância de R$ 0,01 para diferenças de arredondamento.
 */
export function validarSomaAtendimentos(
  valorTotal: number,
  valoresConsultas: number[]
): { ok: boolean; soma: number; diferenca: number } {
  const soma = valoresConsultas.reduce((acc, v) => acc + v, 0);
  const diferenca = Math.abs(soma - valorTotal);
  return { ok: diferenca < 0.01, soma, diferenca };
}
