"use client";

import React from "react";

import { AnacGeralHeaders } from "@/@types/observatorio/@fetch/aeroporto";
import { ChartBuild } from "@/@types/observatorio/shared";
import VerticalScrollableBarChart from "@/components/@global/charts/VerticalScrollableBarChart";
import ChartGrabber from "@/components/@global/features/ChartGrabber";
import { processEmbarqueDesembarqueNaturezaTipo } from "@/functions/process_data/observatorio/aeroporto/embarque/embarqueDesembarqueNaturezaTipo";
import ColorPalette from "@/utils/palettes/charts/ColorPalette";

const CargasEmbarqueDom = ({
  data,
  toCompare = ["Recife"],
  title = "Doméstico Cargas (ton)",
  colors = ColorPalette.default,
  monthRecent,
  subText = 'UF Destino',
  type
}: ChartBuild<AnacGeralHeaders[]>) => {

  const chartData = processEmbarqueDesembarqueNaturezaTipo(
    data,
    toCompare,
    "Doméstica",
    "cargas", 
    type ?? "Embarque",
    monthRecent
  ).map((item) => ({ ...item, total: item.total / 1000 })); // a base da ANAC vem em kg

  return (
    <div className="chart-wrapper ">
      <ChartGrabber>
        <VerticalScrollableBarChart
          data={chartData}
          title={`${type} ${title}`}
          colors={colors}
          xKey="uf"
          bars={[{ dataKey: 'total', name: "Cargas (Ton)" }]}
          height={400} // Altura do viewport visível para scroll
          barSize={30} // Altura individual de cada barra
        />
        {/* Legenda do eixo embaixo, centralizada (como em "País Destino") — girada na
            lateral ela ficava por cima dos números do eixo. */}
        <div className="w-full flex justify-center mt-0.5">
          {subText && (
            <p
              className="text-xs font-semibold leading-4"
              style={{ color: colors[6] }} // Aplica a cor dinamicamente
            >
              {type === "Desembarque" ? subText.replace("Destino", "Origem") : subText}
            </p>
          )}
        </div>
      </ChartGrabber>
    </div>
  );
};

export default CargasEmbarqueDom;
