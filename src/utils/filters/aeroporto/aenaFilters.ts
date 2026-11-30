import { monthHash } from "@/utils/hashs/monthHash";

export const aenaFilters = {
    years: ["2021", "2022", "2023", "2024", "2025", "2026"], // Filtra por ano
    additionalFilters: [
      {
        label: "Mês", // O Mês será preenchido dinamicamente
        options: [], // Deixe vazio para preencher com base nos dados
        selected: [],
        hash: monthHash
      },
      {
        label: "Aeroporto", // Nome dos aeroportos será preenchido dinamicamente
        options: [], // Deixe vazio para preencher com base nos dados
        selected: ["Recife"],
      },
      {
        label: "Classificacao da Viagem",
        displayLabel: "Classificação da Viagem",
        options: [],
        selected: [],
      },
      {
        label: "Escala",
        displayLabel: "Conexão Passageiros",
        options: [],
        selected: [],
      },
      {
        label: "Tipo", // Embarque / Desembarque
        options: [],
        selected: [],
      },
    ],
  };
  