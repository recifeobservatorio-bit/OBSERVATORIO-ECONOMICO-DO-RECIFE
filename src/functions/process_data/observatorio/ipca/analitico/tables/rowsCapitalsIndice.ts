import { IpcaGrupoHeaders } from "@/@types/observatorio/@fetch/ipca";

/** Último mês presente na base de tabelas para a capital (0 se não houver). */
export const latestTableMonth = (data: IpcaGrupoHeaders[], capital: string) =>
  data.reduce((acc, obj: any) => (obj["Capital"] === capital ? Math.max(acc, Number(obj["MÊS"]) || 0) : acc), 0);

export const rowsCapitalsIndice = (
  data: IpcaGrupoHeaders[],
  capital: string,
) => {
  // Último mês com dados desta capital (comparação numérica; o MÊS pode vir como texto/BigInt).
  const recentMonth = latestTableMonth(data, capital);

  const filteredData = data.filter((item) => Number(item["MÊS"]) === recentMonth && item["Capital"] === capital);

  const aggregatedData = filteredData.reduce((acc: { [grupo: string]: {GRUPO: string, VARIAÇÃO_MENSAL: number, VARIAÇÃO_ACUMULADA: number, PESO_TOTAL: number} }, item: any) => {
    const grupo = item["Grupo"];
    const mensal = parseFloat(item["Mensal"]) || 0;
    const acumulado = parseFloat(item["Acumulado"]) || 0;
    const peso = parseFloat(item["Peso"]) || 0;

    if (!acc[grupo]) {
      acc[grupo] = {
        GRUPO: grupo,
        VARIAÇÃO_MENSAL: 0,
        VARIAÇÃO_ACUMULADA: 0,
        PESO_TOTAL: 0,
      };
    }

    acc[grupo].VARIAÇÃO_MENSAL += mensal;
    acc[grupo].VARIAÇÃO_ACUMULADA += acumulado;
    acc[grupo].PESO_TOTAL += peso;

    return acc;
  }, {});

  const totalPesoGeral = Object.values(aggregatedData).reduce(
    (total, item) => total + item.PESO_TOTAL,
    0
  );

  return Object.values(aggregatedData).map((item) => ({
    GRUPO: item.GRUPO,
    VARIAÇÃO_MENSAL: item.PESO_TOTAL ? item.VARIAÇÃO_MENSAL.toFixed(2) : '0.00',
    VARIAÇÃO_ACUMULADA: item.PESO_TOTAL
      ? item.VARIAÇÃO_ACUMULADA.toFixed(2)
      : '0.00',
    PESO_MENSAL: totalPesoGeral ? item.PESO_TOTAL.toFixed(2) : '0.00',
  }));
};
