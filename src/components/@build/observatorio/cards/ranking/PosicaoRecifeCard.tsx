"use client";

import React, { useMemo } from "react";

import { useDashboard } from "@/context/DashboardContext";

// Card do Power BI "Recife frente aos municípios do país" (Ranking de Competitividade):
// colocação e nota do município escolhido (padrão: Recife) no recorte da aba
// (geral, ou a Dimensão / Pilar / Indicador selecionado).
// Capitais do Nordeste (para "Ranking capitais NE", como no Power BI).
const CAPITAIS_NE: [string, string][] = [
  ["São Luís", "MA"], ["Teresina", "PI"], ["Fortaleza", "CE"], ["Natal", "RN"], ["João Pessoa", "PB"],
  ["Recife", "PE"], ["Maceió", "AL"], ["Aracaju", "SE"], ["Salvador", "BA"],
];

const sel = (filters: any, label: string): string[] =>
  filters?.additionalFilters?.find((f: any) => f.label === label)?.selected ?? [];

const PosicaoRecifeCard = ({
  rawData = [],
  year,
  recorte,
}: {
  rawData: any[];
  year: string;
  /** Label do filtro que define o recorte da aba (ex.: "Dimensão"); vazio na aba geral. */
  recorte?: string;
}) => {
  const { filters } = useDashboard() as any;
  const municipio = sel(filters, "Município")[0] ?? "Recife";
  const recorteSel = recorte ? sel(filters, recorte) : [];

  const { linha, total, totalNE, posCapitaisNE } = useMemo(() => {
    const linhas = rawData.filter((r: any) => r["Município"] === municipio);
    const unicos = new Map<string, any>();
    rawData.forEach((r: any) => unicos.set(`${r["Município"]}|${r.UF}`, r));
    const total = unicos.size;
    const totalNE = Array.from(unicos.values()).filter((r: any) => r["Região"] === "Nordeste").length;
    // Com mais de um recorte na base (ex.: "Tudo" em Dimensão) a posição fica ambígua.
    const linha = linhas.length === 1 ? linhas[0] : null;
    let posCapitaisNE: number | null = null;
    if (linha && CAPITAIS_NE.some(([m, uf]) => m === linha["Município"] && uf === linha.UF)) {
      const colocacoes = CAPITAIS_NE.map(([m, uf]) => unicos.get(`${m}|${uf}`)?.["Colocação"])
        .filter((c) => c != null)
        .map(Number);
      posCapitaisNE = colocacoes.filter((c) => c < Number(linha["Colocação"])).length + 1;
    }
    return { linha, total, totalNE, posCapitaisNE };
  }, [rawData, municipio]);

  const nota = linha ? Number(linha["Nota"] ?? linha["Nota normalizada"]) : NaN;
  const titulo = recorte && recorteSel.length === 1 ? `${municipio} - ${recorteSel[0]}` : `${municipio} frente aos municípios do país`;

  return (
    <div className="bi-kpi w-full max-w-[880px] mx-auto mb-4 bg-white dark:bg-[#0C1A28] rounded-md shadow overflow-hidden">
      <div className="bi-kpi-title text-center text-white font-semibold text-sm py-1 bg-[#12239E]">{titulo}</div>
      <div className="grid grid-cols-2 md:grid-cols-4">
        <div className="px-4 py-2 border-l-4 border-[#12239E]">
          <div className="text-xs font-semibold text-gray-700 dark:text-gray-200">Colocação ({year})</div>
          <div className="text-2xl font-bold text-[#12239E] dark:text-gray-100">
            {linha ? `${linha["Colocação"]}º` : "--"}
            {linha && total ? <span className="text-sm font-medium text-gray-500 dark:text-gray-400"> de {total}</span> : null}
          </div>
        </div>
        <div className="px-4 py-2 border-l-4 border-[#E66C37]">
          <div className="text-xs font-semibold text-gray-700 dark:text-gray-200">Nota</div>
          <div className="text-2xl font-bold text-[#12239E] dark:text-gray-100">
            {Number.isFinite(nota) ? nota.toLocaleString("pt-BR", { maximumFractionDigits: 2 }) : "--"}
          </div>
        </div>
        <div className="px-4 py-2 border-l-4 border-[#12239E]">
          <div className="text-xs font-semibold text-gray-700 dark:text-gray-200">Total de municípios do NE</div>
          <div className="text-2xl font-bold text-[#12239E] dark:text-gray-100">{totalNE || "--"}</div>
        </div>
        <div className="px-4 py-2 border-l-4 border-[#E66C37]">
          <div className="text-xs font-semibold text-gray-700 dark:text-gray-200">Ranking capitais NE</div>
          <div className="text-2xl font-bold text-[#12239E] dark:text-gray-100">{posCapitaisNE ? `${posCapitaisNE}º` : "--"}</div>
        </div>
      </div>
      {!linha && (
        <p className="text-center text-xs text-gray-500 dark:text-gray-400 pb-2">
          {recorte ? `Selecione um(a) ${recorte} no filtro para ver a posição.` : "Sem dados para o município neste ano."}
        </p>
      )}
    </div>
  );
};

export default PosicaoRecifeCard;
