// Linhas do CAGED Microdados já vêm somadas (ver MicroCagedData.ts). Nas demais bases cada
// linha vale 1.
const CAMPOS_BASE = ["Ano", "mês", "município", "saldomovimentação", "seção", "__anoMes"];

/** Quantas movimentações a linha vale ao contar pelo campo `campo` (0 = não conta nele). */
export const pesoLinha = (linha: any, campo: string): number => {
  if (linha.__dim !== undefined) {
    const dim = CAMPOS_BASE.includes(campo) ? "base" : campo;
    if (linha.__dim !== dim) return 0;
  }
  return linha.__n ?? 1;
};

/** Admitidos x Demitidos de um sexo ("Homem"/"Mulher"). */
export const movimentacaoPorSexo = (data: any[], sexo: string) => {
  const saldomovimentação: Record<string, number> = {};
  for (const l of data) {
    if (l["sexo"] !== sexo) continue;
    const tipo = l["saldomovimentação"];
    saldomovimentação[tipo] = (saldomovimentação[tipo] || 0) + (l.__n ?? 1);
  }
  return { saldomovimentação };
};
