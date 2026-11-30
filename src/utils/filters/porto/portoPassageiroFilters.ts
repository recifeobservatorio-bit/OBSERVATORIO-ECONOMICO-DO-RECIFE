import { monthHash } from "@/utils/hashs/monthHash";

export const portoPassageiroFilters = {
    years: ["2023", "2024", "2025", "2026"], // Filtra por ano
    additionalFilters: [
      {
        label: "Mes",
        options: [],
        selected: [],
        hash: monthHash
      },
      {
        label: "Operação", // Embarque / Desembarque / Trânsito, como no Power BI
        options: [],
        selected: []
      },
    ],
  };
  