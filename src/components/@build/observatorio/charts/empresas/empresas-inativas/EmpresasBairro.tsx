"use client";

import React from "react";

import VerticalScrollableBarChart from "@/components/@global/charts/VerticalScrollableBarChart";
import ChartGrabber from "@/components/@global/features/ChartGrabber";
import { formatBairroLabel } from "@/utils/formatters/@global/formatBairroLabel";
import { getObjToArr } from "@/utils/formatters/getObjToArr";
import ColorPalette from "@/utils/palettes/charts/ColorPalette";

const EmpresasBairro = ({
  data,
  title = "Empresas por Bairro",
  year,
}: any) => {

  const chartData = getObjToArr<number>(data['nome_bairro'] || {})
    .map((item) => ({ ...item, label: formatBairroLabel(item.label) }))
    .sort((a, b) => b.value - a.value)

  return (
    <div className="chart-wrapper">
      <ChartGrabber>
        {/* Barras deitadas com rolagem: com ~90 bairros, as barras em pé ficavam espremidas
            e os nomes inclinados ilegíveis. */}
        <VerticalScrollableBarChart
          data={chartData}
          title={title}
          xKey="label"
          bars={[{ dataKey: "value", name: "Quantidade" }]}
          colors={ColorPalette.default}
          heightPerCategory={26}
          widthY={140}
          highlightValues={[]}
        />
      </ChartGrabber>
    </div>
  );
};

export default EmpresasBairro;
