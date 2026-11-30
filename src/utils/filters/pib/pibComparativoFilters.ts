export const pibComparativoFilters = {
    years: ["2010", "2011", "2012", "2013", "2014", "2015", "2016", "2017", "2018", "2019", "2020", "2021", "2022", "2023"], // Filtra por ano
    additionalFilters: [
      {
        label: "Nome da Grande Região",
        displayLabel: "Região",
        options: [],
        selected: []
      },
      {
        label: "Sigla da Unidade da Federação",
        displayLabel: "Estado",
        options: [],
        selected: [],
        cascadeFrom: ["Nome da Grande Região"],
      },
      {
        label: "Município - UF",
        displayLabel: "Município",
        options: [],
        selected: ['Recife - PE'],
        allowMultiple: false,
        cascadeFrom: ["Nome da Grande Região", "Sigla da Unidade da Federação"],
      },
    ],
  };
