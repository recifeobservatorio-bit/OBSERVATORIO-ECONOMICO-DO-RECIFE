"use client";

import { useEffect, useState } from "react";

import { BalancaComercialData } from "@/@api/http/to-charts/bal_comercial/BalancaComercialData";
import { BalancaHeaders } from "@/@types/observatorio/@fetch/balanca-comercial";
import { ChartBuild } from "@/@types/observatorio/shared";
import LineChart from "@/components/@global/charts/LineChart";
import ChartGrabber from "@/components/@global/features/ChartGrabber";
import { useDashboard } from "@/context/DashboardContext";
import { processValoresImportacaoExportacaoPorMesAno } from "@/functions/process_data/observatorio/balanca-comercial/comercial/charts/valoresImportacaoExportacaoPorMesAno";
import GraphSkeleton from "@/components/random_temp/GraphSkeleton";
import { applyGenericFilters } from "@/utils/filters/@features/applyGenericFilters";
import ColorPalette from "@/utils/palettes/charts/ColorPalette";

const CargasAnoComparativo = ({
  colors = [ColorPalette.status.badLine, ColorPalette.status.good],
  title = "Valores Importação e Exportação",
}: ChartBuild<BalancaHeaders[]>) => {
  const { filters } = useDashboard();
  const [chartData, setChartData] = useState<any[] | null>(null);

  // Série histórica completa mês a mês (todos os anos), como a "Variação Mensal do IPCA":
  // a barra de período embaixo do gráfico substitui o antigo toggle Mês/Ano.
  // Ignora o filtro de Mês — senão a linha colapsa num ponto só por ano.
  useEffect(() => {
    let cancelled = false;
    new BalancaComercialData("").fetchAllYearsData().then((rows) => {
      if (cancelled) return;
      const filtered = applyGenericFilters(rows, filters, ["Mês"]).filteredData;
      setChartData(processValoresImportacaoExportacaoPorMesAno(filtered));
    });
    return () => {
      cancelled = true;
    };
  }, [filters]);

  if (!chartData) {
    return (
      <div className="chart-wrapper">
        <GraphSkeleton />
      </div>
    );
  }

  return (
    <div className="chart-wrapper">
      <ChartGrabber>
        <LineChart
          data={chartData}
          title={title}
          colors={colors}
          xKey="mes"
          lines={[
            { dataKey: "importacao", name: "Importação" },
            { dataKey: "exportacao", name: "Exportação" },
          ]}
          tooltipEntry=" dólares"
        />
      </ChartGrabber>
    </div>
  );
};

export default CargasAnoComparativo;
