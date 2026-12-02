"use client";

import React, { useMemo } from "react";

// Cards "Ranking Passageiros" / "Ranking Cargas" do Power BI (Aeroportos › AENA):
// posição do aeroporto escolhido (padrão Recife) entre os aeroportos da AENA, no
// recorte de ano/mês/tipo filtrado.

const NAVY = "#12239E";

const posicao = (rows: any[], campo: string, aeroporto: string) => {
  const totais = new Map<string, number>();
  rows.forEach((r) => {
    const nome = r["Aeroporto"];
    if (!nome) return;
    totais.set(nome, (totais.get(nome) ?? 0) + (Number(r[campo]) || 0));
  });
  const alvo = totais.get(aeroporto);
  if (alvo == null) return null;
  let pos = 1;
  totais.forEach((v) => {
    if (v > alvo) pos += 1;
  });
  return pos;
};

const RankingAena = ({
  passageiros = [],
  cargas = [],
  aeroporto = "Recife",
}: {
  passageiros: any[];
  cargas: any[];
  aeroporto?: string;
}) => {
  const pPass = useMemo(() => posicao(passageiros, "Passageiros", aeroporto), [passageiros, aeroporto]);
  const pCarga = useMemo(() => posicao(cargas, "Quantidade", aeroporto), [cargas, aeroporto]);

  return (
    <div className="bi-kpi min-w-[280px] bg-white dark:bg-[#0C1A28] rounded-md shadow overflow-hidden">
      <div className="bi-kpi-title text-center text-white font-semibold text-sm py-1" style={{ background: NAVY }}>
        Ranking - {aeroporto}
      </div>
      <div className="grid grid-cols-2">
        {[
          { rotulo: "Passageiros", p: pPass },
          { rotulo: "Cargas", p: pCarga },
        ].map((it) => (
          <div key={it.rotulo} className="px-3 py-2 border-l-4" style={{ borderColor: NAVY }}>
            <div className="text-xs font-semibold text-gray-700 dark:text-gray-200">{it.rotulo}</div>
            <div className="text-2xl font-bold text-[#12239E] dark:text-gray-100">{it.p == null ? "--" : `${it.p}º`}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RankingAena;
