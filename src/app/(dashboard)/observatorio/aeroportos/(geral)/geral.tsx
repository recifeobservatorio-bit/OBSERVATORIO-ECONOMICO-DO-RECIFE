"use client";

import React, { useRef, useState } from "react";

import { AnacGeralData } from "@/@types/observatorio/@data/aeroportoData";
import { AnacGeralHeaders } from "@/@types/observatorio/@fetch/aeroporto";
import { ChartBuild } from "@/@types/observatorio/shared";
import SectionIconBadge from "@/components/@global/cards/SectionIconBadge";
import FitToScreen from "@/components/@global/features/FitToScreen";
import { SortableDiv } from "@/components/@global/features/SortableDiv";
import { AeroportoIcon } from "@/components/@global/icons/sectionIcons";
import GraphSkeleton from "@/components/random_temp/GraphSkeleton";
import ErrorBoundary from "@/utils/loader/errorBoundary";
import ColorPalette from "@/utils/palettes/charts/ColorPalette";

import RankingAeroportos from "@/components/@build/observatorio/cards/aeroporto/comparativo/RankingAeroportos";

import cards from "./@imports/cards";
import charts from "./@imports/charts";

const Geral: React.FC<ChartBuild & { rankingData?: any[]; aeroporto?: string }> = ({
  data,
  dataSemMes,
  rawData,
  months,
  rankingData = [],
  aeroporto = "Recife",
}) => {
  const [chartOrder, setChartOrder] = useState(charts.map((_, index) => index));
  const sortableContainerRef = useRef<HTMLDivElement>(null);

  return (
    <FitToScreen>
    <div>
      <div className="flex flex-wrap gap-4 justify-center mb-8">
        {cards.map(({ Component }, index) => (
          <React.Suspense fallback={<div>Carregando...</div>} key={index}>
            <Component data={data} color={ColorPalette.default[index]} />
          </React.Suspense>
        ))}
      </div>

      {/* Card "Ranking" do Power BI: posição do aeroporto entre todos os do país */}
      <div className="flex justify-center">
        <div className="w-full max-w-[640px]">
          <RankingAeroportos data={rankingData} base={aeroporto} soBase />
        </div>
      </div>

      <SortableDiv chartOrder={chartOrder} setChartOrder={setChartOrder} sortableContainerRef={sortableContainerRef} style="grid bi-grid-3 items-stretch grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pb-4">
        {chartOrder.map((index) => {
          const { Component } = charts[index];
          return (
            <div
              key={index}
              className={`chart-content-wrapper relative`}
            >
              <SectionIconBadge icon={<AeroportoIcon />} />
              <React.Suspense fallback={<GraphSkeleton />}>
                <ErrorBoundary>
                  <Component data={data as AnacGeralHeaders[]} dataSemMes={dataSemMes as AnacGeralHeaders[]} rawData={rawData as AnacGeralHeaders[]} months={months} />
                </ErrorBoundary>
              </React.Suspense>
            </div>
          );
        })}
      </SortableDiv>
    </div>
    </FitToScreen>
  );
};

export default Geral;
