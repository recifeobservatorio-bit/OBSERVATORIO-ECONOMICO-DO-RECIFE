import { monthHash } from "@/utils/hashs/monthHash";

export const empresasAbertasFechadasFilters = {
    years: ["2023", "2024", "2025", "2026"], // Filtra por ano
    additionalFilters: [
      {
        label: "mes",  
        options: [],  
        selected: [],
        hash: monthHash        
      },
      {
        label: "Opção MEI", // só existe nas empresas fechadas
        options: [],
        selected: [],
      },
      {
        label: "Natureza Jurídica",
        displayLabel: "Tipo Empreendimento",
        options: [],
        selected: [],
      },
      {
        label: "Porte",
        displayLabel: "Porte Empresa",
        options: [],
        selected: [],
      },
    //   {
    //     label: "Municipio",  
    //     options: [],  
    //     selected: ["Recife"],
    //   },      
      // {
      //   label: "Mês",  
      //   options: [],  
      //   selected: [],
      // },
    //   {
    //     label: "município",  
    //     options: [],  
    //     selected: ["Recife-PE"],
    //   },
    //   {
    //     label: "mês",  
    //     options: [],  
    //     selected: [],
    //   },
    //   {
    //     label: "saldomovimentação",  
    //     options: [],  
    //     selected: [],
    //   },
    //   {
    //     label: "grupamento",
    //     options: ['Indústria', 'Comércio', 'Agropecuária', 'Serviços', 'Construção'],  
    //     selected: [],
    //     blocked: true,  
    //   },
    ],
  };