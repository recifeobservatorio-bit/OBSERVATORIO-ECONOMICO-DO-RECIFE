"use client";

import React from "react";

import { AnacGeralHeaders } from "@/@types/observatorio/@fetch/aeroporto";
import { ChartBuild } from "@/@types/observatorio/shared";
import VerticalScrollableBarChart from "@/components/@global/charts/VerticalScrollableBarChart";
import ChartGrabber from "@/components/@global/features/ChartGrabber";
import { processPassageirosPorAeroporto } from "@/functions/process_data/observatorio/aeroporto/geral/charts/passageirosPorAeroporto";
import ColorPalette from "@/utils/palettes/charts/ColorPalette";

const PassageirosPorAeroporto = ({
  rawData = [],
  title = "Passageiros por Aeroporto",
}: ChartBuild<AnacGeralHeaders[]>) => {

  const chartData = processPassageirosPorAeroporto(rawData);

  return (
    <div className="chart-wrapper">
      <ChartGrabber>
        {/* Barras deitadas, igual a "Carga por Aeroporto" e "Decolagens por Aeroporto":
            em pé, os nomes ficavam inclinados e espremidos. */}
        <VerticalScrollableBarChart
          data={chartData}
          title={title}
          colors={ColorPalette.default}
          xKey="aeroporto"
          left={10}
          bars={[{ dataKey: "total", name: "Passageiros" }]}
          heightPerCategory={50}
        />
      </ChartGrabber>
    </div>
  );
};

export default PassageirosPorAeroporto;
