export const combustiveisMunicipalFilters = {
  years: ["2018", "2019", "2020", "2021", "2022", "2023", "2024", "2025", "2026"],
  additionalFilters: [
    {
      label: "MÊS",
      options: ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"],
      selected: [],
    },
    {
      label: "REGIÃO",
      options: ["Norte", "Nordeste", "Centro Oeste", "Sudeste", "Sul"],
      selected: [],
    },
    {
      label: "PRODUTO",
      options: ["Etanol Hidratado", "Gasolina Aditivada", "Gasolina Comum", "Glp", "Gnv", "Oleo Diesel", "Oleo Diesel S10"],
      selected: ["Gasolina Comum"],
      // Volta pra Gasolina Comum no "Limpar Filtros" (o serviço já usa ela quando
      // nada está marcado, então mostrar "Tudo" seria enganoso).
      keepOnReset: true,
    },
    {
      label: "ESTADO",
      options: ["AC","AL","AM","AP","BA","CE","DF","ES","GO","MA","MG","MS","MT","PA","PB","PE","PI","PR","RJ","RN","RO","RR","RS","SC","SE","SP","TO"],
      selected: [],
    },
  ],
};
