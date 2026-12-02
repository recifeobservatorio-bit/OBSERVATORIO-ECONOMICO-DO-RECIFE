"use client";
import React, { useEffect, useMemo, useRef } from "react";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

import { paisesCoordsDicts } from "@/utils/dicts/balanca-comercial/paisesCoordsDicts";
import WithChartMenu from "@/components/@global/features/WithChartMenu";
import { observeMapResize } from "../observeMapResize";

// Mapa do Power BI "<Município> - Importação e Exportação" (Balança Comparativo):
// uma bolha por país, do tamanho do total negociado (US$) com o município no recorte
// filtrado. Cor: azul quando o país mais compra do município (exportação), laranja
// quando mais vende (importação).

const AZUL = "#12239E";
const LARANJA = "#E66C37";

const usd = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

type Totais = { exp: number; imp: number };

export default function PaisesImportacaoExportacaoMapa({ data = [], municipio }: { data: any[]; municipio?: string }) {
  const mapRef = useRef<HTMLDivElement | null>(null);

  const porPais = useMemo(() => {
    const m = new Map<string, Totais>();
    if (!municipio) return m;
    for (const r of data) {
      if (r["Município"] !== municipio) continue;
      const pais = r["País"];
      if (!pais || !paisesCoordsDicts[pais]) continue;
      const t = m.get(pais) ?? { exp: 0, imp: 0 };
      const v = Number(r["Valor US$"]) || 0;
      if (r.tipo === "Exportação") t.exp += v;
      else if (r.tipo === "Importação") t.imp += v;
      m.set(pais, t);
    }
    return m;
  }, [data, municipio]);

  useEffect(() => {
    if (!mapRef.current) return;

    const map = L.map(mapRef.current, { minZoom: 1, worldCopyJump: true }).setView([15, -20], 1);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 8,
      attribution: "&copy; OpenStreetMap · Observatório Econômico do Recife",
    }).addTo(map);
    const stopResizeWatch = observeMapResize(map, mapRef.current);

    const maior = Math.max(1, ...Array.from(porPais.values()).map((t) => t.exp + t.imp));
    porPais.forEach((t, pais) => {
      const total = t.exp + t.imp;
      if (total <= 0) return;
      const [lat, lng] = paisesCoordsDicts[pais];
      L.circleMarker([lat, lng], {
        radius: 4 + Math.sqrt(total / maior) * 26,
        fillColor: t.exp >= t.imp ? AZUL : LARANJA,
        color: "#fff",
        weight: 1,
        fillOpacity: 0.75,
      })
        .bindPopup(
          `<div style="min-width:170px">
            <h3 style="margin:0;color:${AZUL};font-size:15px">${pais}</h3>
            <hr style="border:0;height:1px;background:#ddd;margin:6px 0">
            <p style="margin:0;font-size:13px"><strong>Exportação:</strong> ${usd(t.exp)}</p>
            <p style="margin:0;font-size:13px"><strong>Importação:</strong> ${usd(t.imp)}</p>
            <p style="margin:4px 0 0;font-size:13px"><strong>Total:</strong> ${usd(total)}</p>
          </div>`
        )
        .addTo(map);
    });

    return () => {
      stopResizeWatch();
      map.remove();
    };
  }, [porPais]);

  return (
    // Menu "•••" como nos gráficos
    <WithChartMenu title={municipio ? `${municipio} - Importação e Exportação` : "Importação e Exportação"} fill>
    <div className="w-full h-full">
      <div className="flex w-full justify-center mb-2 text-lg">
        <strong>{municipio ? `${municipio} - Importação e Exportação` : "Selecione um município para comparar"}</strong>
      </div>
      <div className="flex justify-center gap-4 text-xs mb-2 text-gray-700 dark:text-gray-300">
        <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded-full" style={{ background: AZUL }} /> Mais exportação</span>
        <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded-full" style={{ background: LARANJA }} /> Mais importação</span>
      </div>
      <div ref={mapRef} style={{ height: "380px", width: "100%" }} />
    </div>
    </WithChartMenu>
  );
}
