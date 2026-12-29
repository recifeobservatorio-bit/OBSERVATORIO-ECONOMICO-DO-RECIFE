"use client";

import React from "react";

import LineChart from "@/components/@global/charts/LineChart";
import ChartGrabber from "@/components/@global/features/ChartGrabber";
import { monthShortName } from "@/utils/formatters/@global/monthShortName";
import ColorPalette from "@/utils/palettes/charts/ColorPalette";

// "Análise Comparativa da Variação do Saldo" do Power BI: saldo mensal (todos os anos)
// de cada município escolhido na busca da aba Comparativo.
const VariacaoSaldoComparativo = ({
  data = [],
  municipios = [],
  colors = ColorPalette.default,
  title = "Análise Comparativa da Variação do Saldo",
}: any) => {
  const selected: string[] = municipios.filter(Boolean);
  const byMes = new Map<string, any>();
  (data as any[]).forEach((r) => {
    if (!selected.includes(r.Municipio)) return;
    const mes = Number(r.Mes);
    if (!(mes >= 1 && mes <= 12)) return;
    const chave = `${r.Ano}-${String(mes).padStart(2, "0")}`;
    if (!byMes.has(chave)) {
      const row: any = { chave, label: `${monthShortName(mes)}/${r.Ano}` };
      selected.forEach((m) => (row[m] = 0));
      byMes.set(chave, row);
    }
    byMes.get(chave)[r.Municipio] += Number(r.Saldos) || 0;
  });
  const chartData = Array.from(byMes.values()).sort((a, b) => a.chave.localeCompare(b.chave));

  return (
    <div className="chart-wrapper">
      <ChartGrabber>
        <LineChart
          data={chartData}
          title={title}
          colors={colors}
          xKey="label"
          lines={selected.map((m) => ({ dataKey: m, name: m, strokeWidth: 2 }))}
        />
      </ChartGrabber>
    </div>
  );
};

export default VariacaoSaldoComparativo;
