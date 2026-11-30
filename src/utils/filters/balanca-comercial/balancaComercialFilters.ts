export const balancaComercialFilters = {
  years: ["2021", "2022", "2023", "2024", "2025", "2026"], // Filtra por ano
  additionalFilters: [
    {
      label: "Mês", // O Mês será preenchido dinamicamente
      options: [], // Deixe vazio para preencher com base nos dados
      selected: []
    },
    {
      label: "Município", // Município será preenchido dinamicamente
      options: [], // Deixe vazio para preencher com base nos dados
      selected: ["Recife - PE"],
      cascadeFrom: ["UF do Município"],
    },
    {
      label: "UF do Município", // UF será preenchido dinamicamente
      displayLabel: "Estado",
      options: [], 
      selected: []
    },
    {
      label: "País", // País será preenchido dinamicamente
      options: [], // Deixe vazio para preencher com base nos dados
      selected: [],
    },
    {
      label: "Continente", // Continente será preenchido dinamicamente
      options: [],
      selected: [],
    },
    {
      label: "tipo",
      displayLabel: "Ação", // Importação / Exportação, como no Power BI
      options: [],
      selected: [],
    },
    {
      label: "Descrição SH4",
      displayLabel: "Produtos comercializados",
      options: [],
      selected: [],
    },
  ],
};
