"use client";

import React from "react";

import { monthLongName } from "@/utils/formatters/@global/monthLongName";

// Card "Empresas <município> — Abertas / Fechadas" do Power BI (Abertura e Fechamento):
// um para o Recife (sempre visível) e outro para o município escolhido para comparar.
// Mostra o último mês do recorte filtrado.

const CORES = ["#12239E", "#E66C37"];

const ultimoMes = (mes: Record<string, number> = {}) =>
  Object.keys(mes).map(Number).filter((m) => !isNaN(m)).sort((a, b) => b - a)[0];

const AbertasFechadasMunicipio = ({ data, municipios }: { data: any; municipios: string[] }) => {
  if (!data?.empresas) return null;
  return (
    <div className="flex flex-wrap gap-4 justify-center mb-4">
      {municipios.slice(0, 2).map((municipio, i) => {
        const abertas = data.empresas.ativas?.[municipio]?.mes ?? {};
        const fechadas = data.empresas.inativas?.[municipio]?.mes ?? {};
        const mes = ultimoMes(abertas) ?? ultimoMes(fechadas);
        const nomeMes = mes ? monthLongName(mes) : "";
        const n = (v: any) => (Number(v) || 0).toLocaleString("pt-BR");
        return (
          <div key={municipio} className="bi-kpi flex-1 min-w-[260px] max-w-[460px] bg-white dark:bg-[#0C1A28] rounded-md shadow overflow-hidden">
            <div className="bi-kpi-title text-center text-white font-semibold text-sm py-1" style={{ background: CORES[i] }}>
              Empresas {municipio}{nomeMes ? ` (${nomeMes})` : ""}
            </div>
            <div className="grid grid-cols-2">
              <div className="px-3 py-2 border-l-4" style={{ borderColor: CORES[i] }}>
                <div className="text-xs font-semibold text-gray-700 dark:text-gray-200">Abertas</div>
                <div className="text-2xl font-bold text-[#12239E] dark:text-gray-100">{mes ? n(abertas[mes]) : "--"}</div>
              </div>
              <div className="px-3 py-2 border-l-4" style={{ borderColor: CORES[i] }}>
                <div className="text-xs font-semibold text-gray-700 dark:text-gray-200">Fechadas</div>
                <div className="text-2xl font-bold text-[#12239E] dark:text-gray-100">{mes ? n(fechadas[mes]) : "--"}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default AbertasFechadasMunicipio;
