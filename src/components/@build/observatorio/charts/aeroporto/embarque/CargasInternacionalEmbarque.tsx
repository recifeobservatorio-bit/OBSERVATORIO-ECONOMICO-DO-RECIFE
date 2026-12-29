"use client";

import React from "react";

import { AnacGeralHeaders } from "@/@types/observatorio/@fetch/aeroporto";
import { ChartBuild } from "@/@types/observatorio/shared";
import HorizontalScrollableBarChart from "@/components/@global/charts/HorizontalScrollableBarChart";
import ChartGrabber from "@/components/@global/features/ChartGrabber";
import { processEmbarqueDesembarqueNaturezaTipo } from "@/functions/process_data/observatorio/aeroporto/embarque/embarqueDesembarqueNaturezaTipo";
import ColorPalette from "@/utils/palettes/charts/ColorPalette";

const CargasIntEmbarque = ({
  data,
  toCompare = ["Recife"],
  title = "Internacional Cargas (ton)",
  colors = ColorPalette.default,
  monthRecent,
  subText = 'País Destino',
  type
}: ChartBuild<AnacGeralHeaders[]>) => {

  const chartData = processEmbarqueDesembarqueNaturezaTipo(
    data,
    toCompare,
    'Internacional',
    "cargas",
    type ?? "Embarque",
    monthRecent
  ).map((item) => ({ ...item, total: item.total / 1000 })); // a base da ANAC vem em kg

  return (
    <div className="chart-wrapper">
      <ChartGrabber>
        <HorizontalScrollableBarChart
          data={chartData}
          title={`${type} ${title}`}
          colors={[colors[1]]}
          xKey="uf"
          bars={[{ dataKey: "total", name: "Cargas (Ton)" }]}
          height={400} // Altura do viewport visível para scroll
          barSize={30} // Altura individual de cada barra
          widthMultiply={130}
          heightToPass={285}
        />
        <div className="w-full flex justify-center mt-0.5">
          {subText && (
            <p
              className="text-xs font-semibold leading-4"
              style={{ color: colors[1] }} // Aplica a cor dinamicamente
            >
              {type === "Desembarque" ? subText.replace("Destino", "Origem") : subText}
            </p>
          )}
        </div>
      </ChartGrabber>
    </div>
  );
};

export default CargasIntEmbarque;
