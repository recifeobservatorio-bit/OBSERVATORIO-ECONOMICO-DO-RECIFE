"use client";

import React, { useEffect, useMemo, useState } from "react";

import { PortoGeralData } from "@/@types/observatorio/@data/portoData";
import { ChartBuild } from "@/@types/observatorio/shared";
import ScrollableBarChart from "@/components/@global/charts/VerticalScrollableBarChart";
import ChartGrabber from "@/components/@global/features/ChartGrabber";
import { useOptionalDashboard } from "@/context/DashboardContext";
import {
  carregarResumoPortos,
  recorteDosFiltros,
  ResumoPortos,
  totaisPorPorto,
} from "@/utils/porto/resumoOperacaoPortos";
import ColorPalette from "@/utils/palettes/charts/ColorPalette";

// "Operação dos Portos do País (Ton)" do Power BI: todos os portos do Brasil por
// tonelagem. A base de cargas que o site carrega só tem os portos de PE (os outros
// ficavam zerados), então este gráfico lê um resumo do país inteiro gerado por
// scripts/build_porto_operacao_portos.mjs. Respeita Ano, Mês, Estado, Ação e Produto;
// os portos marcados em "Porto Atracação" aparecem destacados em vez de filtrar.
const OperacaoPortos = ({
  title = "Operação dos Portos do País (Ton)",
}: ChartBuild<PortoGeralData>) => {
  const filters = useOptionalDashboard()?.filters as any;
  const [resumo, setResumo] = useState<ResumoPortos | null>(null);

  useEffect(() => {
    let vivo = true;
    carregarResumoPortos()
      .then((r) => vivo && setResumo(r))
      .catch((e) => console.error("Operação dos Portos:", e));
    return () => {
      vivo = false;
    };
  }, []);

  const recorte = recorteDosFiltros(filters);
  const chave = JSON.stringify(recorte);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const chartData = useMemo(() => (resumo ? totaisPorPorto(resumo, recorte) : []), [resumo, chave]);

  return (
    <div className="chart-wrapper">
      <ChartGrabber>
        <ScrollableBarChart
          data={chartData}
          title={title}
          xKey="porto"
          bars={[{ dataKey: "carga", name: "Porto (Ton)" }]}
          colors={ColorPalette.default}
          heightPerCategory={50}
          widthY={150}
          highlightValues={recorte.portosMarcados.length ? recorte.portosMarcados : ["Recife"]}
          emphasis={false}
        />
      </ChartGrabber>
    </div>
  );
};

export default OperacaoPortos;
