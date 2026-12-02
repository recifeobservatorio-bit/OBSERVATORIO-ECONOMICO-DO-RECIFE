"use client";

import React, { useEffect, useMemo, useState } from "react";

import { PortoGeralData } from "@/@types/observatorio/@data/portoData";
import { ChartBuild } from "@/@types/observatorio/shared";
import ScrollableBarChart from "@/components/@global/charts/VerticalScrollableBarChart";
import ChartGrabber from "@/components/@global/features/ChartGrabber";
import { useOptionalDashboard } from "@/context/DashboardContext";
import ColorPalette from "@/utils/palettes/charts/ColorPalette";

// "Operação dos Portos do País (Ton)" do Power BI: todos os portos do Brasil por
// tonelagem. A base de cargas que o site carrega só tem os portos de PE (os outros
// ficavam zerados), então este gráfico lê um resumo do país inteiro gerado por
// scripts/build_porto_operacao_portos.mjs. Respeita Ano, Mês, Estado, Ação e Produto;
// os portos marcados em "Porto Atracação" aparecem destacados em vez de filtrar.

type Resumo = {
  portos: string[];
  ufs: string[];
  acoes: string[];
  produtos: string[];
  /** [porto, uf, ano, mês, ação, produto, toneladas] — os 4 nomes como índices */
  linhas: [number, number, number, number, number, number, number][];
};

let resumoCache: Promise<Resumo> | null = null;
const carregarResumo = () => {
  if (!resumoCache) {
    resumoCache = fetch("/data/porto_operacao_portos.json").then((r) => {
      if (!r.ok) throw new Error(`porto_operacao_portos.json: ${r.status}`);
      return r.json();
    });
    resumoCache.catch(() => (resumoCache = null));
  }
  return resumoCache;
};

const OperacaoPortos = ({
  title = "Operação dos Portos do País (Ton)",
}: ChartBuild<PortoGeralData>) => {
  const filters = useOptionalDashboard()?.filters as any;
  const [resumo, setResumo] = useState<Resumo | null>(null);

  useEffect(() => {
    let vivo = true;
    carregarResumo()
      .then((r) => vivo && setResumo(r))
      .catch((e) => console.error("Operação dos Portos:", e));
    return () => {
      vivo = false;
    };
  }, []);

  const sel = (label: string): string[] =>
    filters?.additionalFilters?.find((f: any) => f.label === label)?.selected ?? [];
  const ano = Number(filters?.year ?? filters?.years?.[filters.years.length - 1]);
  const meses = sel("Mes");
  const ufs = sel("SGUF");
  const acoes = sel("Ação");
  const produtos = sel("Produto");
  const portosMarcados = sel("Porto Atracação");

  const chartData = useMemo(() => {
    if (!resumo) return [];
    const ok = (lista: string[], valor: string) => !lista.length || lista.includes(valor);
    const porPorto = new Map<number, number>();
    for (const [p, u, a, m, ac, pr, t] of resumo.linhas) {
      if (ano && a !== ano) continue;
      if (!ok(meses, String(m))) continue;
      if (!ok(ufs, resumo.ufs[u])) continue;
      if (!ok(acoes, resumo.acoes[ac])) continue;
      if (!ok(produtos, resumo.produtos[pr])) continue;
      porPorto.set(p, (porPorto.get(p) ?? 0) + t);
    }
    return Array.from(porPorto, ([p, carga]) => ({ porto: resumo.portos[p], carga }))
      .filter((d) => d.carga > 0)
      .sort((a, b) => b.carga - a.carga);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumo, ano, meses.join("|"), ufs.join("|"), acoes.join("|"), produtos.join("|")]);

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
          highlightValues={portosMarcados.length ? portosMarcados : ["Recife"]}
          emphasis={false}
        />
      </ChartGrabber>
    </div>
  );
};

export default OperacaoPortos;
