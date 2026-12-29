"use client";

import React, {  useMemo, useRef, useState } from "react";

import SectionIconBadge from "@/components/@global/cards/SectionIconBadge";
import FitToScreen from "@/components/@global/features/FitToScreen";
import { SortableDiv } from "@/components/@global/features/SortableDiv";
import { EmpresasIcon } from "@/components/@global/icons/sectionIcons";
import GraphSkeleton from "@/components/random_temp/GraphSkeleton";
import ErrorBoundary from "@/utils/loader/errorBoundary";
import ColorPalette from "@/utils/palettes/charts/ColorPalette";

import cards from "./@imports/cards";
import charts from "./@imports/charts";
import { geralAccFieldFunction, geralAccFunction } from "@/functions/process_data/observatorio/rais/demografia/geralFuncition";

// Fora do componente: recriada a cada renderização, invalidava o useMemo e refazia a conta
// sobre todas as empresas várias vezes (a aba chegava a levar mais de 1 minuto).
const params = ['Municipio', 'mes', 'Subclasse', 'nome_secao', 'secao'];

const EmpresasClasses = ({
  data,
  year,
}: {
  data: any;
  year: string;
}) => {
  const [chartOrder, setChartOrder] = useState(charts.map((_, index) => index));

  const sortableContainerRef = useRef<HTMLDivElement>(null);
 
 
  const chartData = useMemo(() => {
    const empresas = geralAccFieldFunction(data['empresas'], params, 'Estabelecimentos')
    // 'mesPast' é o ano anterior inteiro, por mês (sem filtro de mês) — usado pelos cards
    // pra comparar o período atual com o mesmo período do ano passado.
    empresas.mesPast = data['past'] ? geralAccFieldFunction(data['past'], ['mes'], 'Estabelecimentos').mes : {}

    return {
      empresas,
      rawData: {
        municipio: geralAccFieldFunction(data['rawData']['municipio'], params, 'Estabelecimentos'),
        mes: geralAccFieldFunction(data['rawData']['mes'], params, 'Estabelecimentos')
      }
    }
  }, [data])
  

  return (
    <FitToScreen>
    <div>
      <div className="flex flex-wrap gap-4 justify-center mb-8">
        {cards.map(({ Component }, index) => (
          <React.Suspense fallback={<div>Carregando...</div>} key={index}>
            <ErrorBoundary>
              <Component
                data={chartData}
                year={year}
                color={ColorPalette.default[index]}
              />
            </ErrorBoundary>
          </React.Suspense>
        ))}
      </div>

      <SortableDiv chartOrder={chartOrder} setChartOrder={setChartOrder} sortableContainerRef={sortableContainerRef} style="flex flex-wrap items-center justify-center gap-8 pb-16">
        {chartOrder.map((index) => {
          const { Component } = charts[index];
          return (
            <div
              key={index}
              className={`chart-content-wrapper relative grow basis-full sm:basis-[calc(50%-1rem)] lg:basis-[calc(33.333%-1.333rem)]`}
            >
              <SectionIconBadge icon={<EmpresasIcon />} />
              <React.Suspense fallback={<GraphSkeleton />}>
                <ErrorBoundary>
                  <Component data={chartData} />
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

export default EmpresasClasses;
