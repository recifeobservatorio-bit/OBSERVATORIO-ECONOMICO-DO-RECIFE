"use client";

import React, { useEffect, useMemo, useState } from "react";

import { useOptionalDashboard } from "@/context/DashboardContext";
import {
  carregarResumoPortos,
  recorteDosFiltros,
  ResumoPortos,
  totaisPorPorto,
} from "@/utils/porto/resumoOperacaoPortos";

// Card "Principais Totalizadores (Ton)" do Power BI (Portos › Movimentação):
// movimentação de cargas e ranking nacional de cada porto marcado em
// "Porto Atracação" (padrão Recife e Suape), no recorte de ano/mês/estado/ação/produto.

const CORES = ["#12239E", "#E66C37"];
const ton = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 0 });

const TotalizadoresPortos = () => {
  const filters = useOptionalDashboard()?.filters as any;
  const [resumo, setResumo] = useState<ResumoPortos | null>(null);

  useEffect(() => {
    let vivo = true;
    carregarResumoPortos()
      .then((r) => vivo && setResumo(r))
      .catch((e) => console.error("Totalizadores dos portos:", e));
    return () => {
      vivo = false;
    };
  }, []);

  const recorte = recorteDosFiltros(filters);
  const chave = JSON.stringify(recorte);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const ranking = useMemo(() => (resumo ? totaisPorPorto(resumo, recorte) : []), [resumo, chave]);
  const portos = (recorte.portosMarcados.length ? recorte.portosMarcados : ["Recife"]).slice(0, 2);

  return (
    <div className="flex flex-wrap gap-3">
      {portos.map((porto, i) => {
        const pos = ranking.findIndex((r) => r.porto === porto);
        const carga = pos >= 0 ? ranking[pos].carga : 0;
        return (
          <div key={porto} className="bi-kpi flex-1 min-w-[220px] bg-white dark:bg-[#0C1A28] rounded-md shadow overflow-hidden">
            <div className="bi-kpi-title text-center text-white font-semibold text-sm py-1" style={{ background: CORES[i] }}>
              Principais Totalizadores (Ton) - {porto}
            </div>
            <div className="grid grid-cols-2">
              <div className="px-3 py-2 border-l-4" style={{ borderColor: CORES[i] }}>
                <div className="text-xs font-semibold text-gray-700 dark:text-gray-200">Movimentação de cargas</div>
                <div className="text-xl font-bold text-[#12239E] dark:text-gray-100">{resumo ? ton(carga) : "…"}</div>
              </div>
              <div className="px-3 py-2 border-l-4" style={{ borderColor: CORES[i] }}>
                <div className="text-xs font-semibold text-gray-700 dark:text-gray-200">Ranking nacional</div>
                <div className="text-xl font-bold text-[#12239E] dark:text-gray-100">{!resumo ? "…" : pos >= 0 ? `${pos + 1}º` : "--"}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default TotalizadoresPortos;
