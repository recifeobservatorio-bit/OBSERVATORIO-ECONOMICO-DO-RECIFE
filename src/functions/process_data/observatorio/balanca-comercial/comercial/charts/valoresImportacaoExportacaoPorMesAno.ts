import { BalancaHeaders } from "@/@types/observatorio/@fetch/balanca-comercial";

const MES_NUM: Record<string, number> = {
  Janeiro: 1,
  Fevereiro: 2,
  Março: 3,
  Abril: 4,
  Maio: 5,
  Junho: 6,
  Julho: 7,
  Agosto: 8,
  Setembro: 9,
  Outubro: 10,
  Novembro: 11,
  Dezembro: 12,
};

// Série histórica completa, um ponto por mês de cada ano ("jan./2023" ... "dez./2025"),
// no mesmo formato da "Variação Mensal do IPCA" — o LineChart mostra a barra de período
// embaixo quando a série passa de 24 pontos, então não precisa mais do toggle Mês/Ano.
export const processValoresImportacaoExportacaoPorMesAno = (
  data: BalancaHeaders[]
): { mes: string; importacao: number; exportacao: number }[] => {
  const byKey: Record<string, { ano: number; mes: number; importacao: number; exportacao: number }> = {};

  data.forEach((item) => {
    const ano = Number(item["Ano"]);
    const mes = MES_NUM[item["Mês"]];
    if (!ano || !mes) return;

    const key = `${ano}-${String(mes).padStart(2, "0")}`;
    if (!byKey[key]) byKey[key] = { ano, mes, importacao: 0, exportacao: 0 };

    const valor = item["Valor US$"] || 0;
    if (item["tipo"] === "Importação") byKey[key].importacao += valor;
    else if (item["tipo"] === "Exportação") byKey[key].exportacao += valor;
  });

  return Object.values(byKey)
    .sort((a, b) => a.ano - b.ano || a.mes - b.mes)
    .map(({ ano, mes, importacao, exportacao }) => ({
      mes: `${new Date(0, mes - 1).toLocaleString("pt-BR", { month: "short" })}/${ano}`,
      importacao,
      exportacao,
    }));
};
