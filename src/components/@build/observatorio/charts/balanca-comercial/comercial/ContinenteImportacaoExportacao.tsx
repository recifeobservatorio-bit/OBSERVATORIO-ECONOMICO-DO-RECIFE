"use client";

import { BalancaHeaders } from "@/@types/observatorio/@fetch/balanca-comercial";
import { ChartBuild } from "@/@types/observatorio/shared";
import VerticalScrollableBarChart from "@/components/@global/charts/VerticalScrollableBarChart";
import ChartGrabber from "@/components/@global/features/ChartGrabber";
import { processImportacaoExportacaoPorContinente } from "@/functions/process_data/observatorio/balanca-comercial/comercial/charts/continentesImportacaoExportacao";
import ColorPalette from "@/utils/palettes/charts/ColorPalette";

const ImportacaoExportacaoContinente = ({
  data = [],
  colors = [ColorPalette.status.bad, ColorPalette.status.good],
  title="Importação vs Exportação por Continente"
}: ChartBuild<BalancaHeaders[]>) => {
  const chartData = processImportacaoExportacaoPorContinente(data);

  // console.log('Balanca comercial ->', chartData)
  // continente: "Ásia"
  // exportacao: 1973084
  // importacao: 87879680

  return (
    <div className="chart-wrapper">
      <ChartGrabber>
        {/* Legenda própria: o gráfico de barras deitadas não mostra legenda no modo tela única. */}
        <div className="flex justify-center gap-4 text-xs text-gray-700 dark:text-gray-300 mb-1">
          <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded-sm" style={{ background: colors[0] }} /> Importação</span>
          <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded-sm" style={{ background: colors[1] }} /> Exportação</span>
        </div>
        {/* Barras deitadas, uma linha por continente (como no Power BI): em pé, os rótulos
            de valor de importação e exportação se sobrepunham. */}
        <VerticalScrollableBarChart
          data={chartData}
          title={title}
          colors={colors}
          xKey="continente"
          bars={[
            { dataKey: "importacao", name: "Importação" },
            { dataKey: "exportacao", name: "Exportação" },
          ]}
          heightPerCategory={46}
          widthY={120}
          highlightValues={[]}
        />
      </ChartGrabber>
    </div>
  );
};

export default ImportacaoExportacaoContinente;
