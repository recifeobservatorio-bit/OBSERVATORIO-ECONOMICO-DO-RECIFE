"use client";

import { useSearchParams, useRouter } from "next/navigation";
import React, { useState, useEffect } from "react";

import { LoadingScreen } from "@/components/home/LoadingScreen";
import { useDashboard } from "@/context/DashboardContext";
import { CombustiveisDataResult } from "@/@types/observatorio/@data/combustiveisData";
import { getYearSelected } from "@/utils/filters/@global/getYearSelected";

import Comparativo from "./(comparativo)/comparativo";
import Estadual from "./(estadual)/estadual";
import Geral from "./(geral)/geral";
import Municipal from "./(municipal)/municipal";
import Regional from "./(regional)/regional";

const TABS = [
  { key: "geral",       label: "ANP Geral",    gradient: "from-orange-500 to-orange-700" },
  { key: "comparativo", label: "ANP Comparativo",  gradient: "from-blue-500 to-blue-700" },
  { key: "regional",    label: "ANP Regional",     gradient: "from-green-500 to-green-700" },
  { key: "estadual",    label: "ANP Estadual",     gradient: "from-purple-500 to-purple-700" },
  { key: "municipal",   label: "ANP Municipal",    gradient: "from-red-500 to-red-700" },
];

const CombustiveisPage = () => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { isLoading, data, filters } = useDashboard();
  const [activeTab, setActiveTab] = useState("geral");

  useEffect(() => {
    const tab = searchParams.get("tab");
    if (tab && tab !== activeTab) {
      setActiveTab(tab);
    } else if (!tab) {
      setActiveTab("geral");
      router.replace("?tab=geral");
    }
  }, [searchParams]);

  const handleNavigation = (tab: string) => {
    router.replace(`?tab=${tab}`);
  };

  const year = getYearSelected(filters);
  const municipio = filters?.additionalFilters?.find((f) => f.label === "MUNICÍPIO")?.selected?.[0];
  const combustiveisData = data as CombustiveisDataResult | null;

  const renderContent = () => {
    if (!combustiveisData) return <div className="text-center text-gray-600 dark:text-gray-400 mt-12">Carregando dados...</div>;

    switch (activeTab) {
      case "geral":
        return <Geral data={combustiveisData?.geral} year={year} />;
      case "comparativo":
        return <Comparativo data={combustiveisData?.comparativo} year={year} municipio={municipio} />;
      case "regional":
        return <Regional data={combustiveisData?.regional} year={year} />;
      case "estadual":
        return <Estadual data={combustiveisData?.estadual} year={year} />;
      case "municipal":
        return <Municipal data={combustiveisData?.municipal} year={year} />;
      default:
        return <Geral data={combustiveisData?.geral} year={year} />;
    }
  };

  if (isLoading) return <LoadingScreen />;

  return (
    <div className="bi-page">
      <h1 className="bi-page-title">
        Combustíveis ANP
      </h1>

      {/* Abas */}
      <div className="bi-tabs">
        {TABS.map(({ key, label, gradient }) => (
          <button
            key={key}
            onClick={() => handleNavigation(key)}
            className={`bi-tab ${
              activeTab === key
                ? "bi-tab-active"
                : ""
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {renderContent()}
    </div>
  );
};

export default CombustiveisPage;
