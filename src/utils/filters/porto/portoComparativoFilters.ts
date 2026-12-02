import { monthHash } from "@/utils/hashs/monthHash";

export const portoComparativoFilters = {
    years: ["2023", "2024", "2025", "2026"], // Filtra por ano
    additionalFilters: [
      {
        label: "Mes", // O Mês será preenchido dinamicamente
        options: [], // Deixe vazio para preencher com base nos dados
        selected: [],
        noMonthDefault: true, // no Power BI, Portos abre com Mês = Tudo
        hash: monthHash
      },
      {
        label: "Município", // O Mês será preenchido dinamicamente
        options: [], // Deixe vazio para preencher com base nos dados
        selected: []
      },
      {
        label: "SGUF", // sigla da UF do porto (coluna da ANTAQ)
        displayLabel: "Estado",
        options: [], // Deixe vazio para preencher com base nos dados
        selected: []
      },
      { 
        label: "Ação", // O Mês será preenchido dinamicamente
        options: [], // Deixe vazio para preencher com base nos dados
        selected: []
      },
      {
        label: "Produto", // Como no Power BI; aplicado nas cargas
        options: [],
        selected: []
      },
    ],
  };
  