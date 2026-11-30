export const rankingIndicadorFilters = {
  years: ["2021", "2022", "2023", "2024", "2025"], // Filtra por ano
  additionalFilters: [
    {
      label: "Região", // O Mês será preenchido dinamicamente
      options: [], // Deixe vazio para preencher com base nos dados
      selected: []
    },
    {
      label: "UF", // O Mês será preenchido dinamicamente
      options: [], // Deixe vazio para preencher com base nos dados
      selected: []
    },
    {
      label: "Município", // O Mês será preenchido dinamicamente
      options: [], // Deixe vazio para preencher com base nos dados
      selected: ["Recife"]
    },
    {
      // Coluna sem acento no parquet de indicadores
      label: "Dimensao",
      displayLabel: "Dimensão",
      options: [],
      selected: [],
    },
    {
      label: "Pilar",
      options: [],
      selected: [],
      cascadeFrom: ["Dimensao"],
    },
    {
      label: "Indicador", // O Mês será preenchido dinamicamente
      options: [], // Deixe vazio para preencher com base nos dados
      selected: ['Dependência fiscal'],
      allowMultiple: false,
      cascadeFrom: ["Dimensao", "Pilar"],
    },
  ],
};
