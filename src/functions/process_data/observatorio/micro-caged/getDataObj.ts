import { geralAccFunction } from "../rais/demografia/geralFuncition"

import { movimentacaoPorSexo } from "./pesoLinha"

export const getDataObj = (data: any[]) => {
  const geralInfos = geralAccFunction(data || [], ['salário', 'saldomovimentação', "tamestabjan", "graudeinstrução", "sexo", "seção", "raçacor", "horascontratuais", "idade"])
  const womanInfos = { saldoMulher: movimentacaoPorSexo(data, "Mulher")}
  const manInfos = { saldoHomem: movimentacaoPorSexo(data, "Homem")}

  return { ...geralInfos, ...womanInfos, ...manInfos }
}