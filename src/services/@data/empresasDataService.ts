import { EmpresasData } from "@/@api/http/to-charts/empresas/EmpresasData";
import { applyGenericFilters } from "@/utils/filters/@features/applyGenericFilters";
import { applyHashedFilters } from "@/utils/filters/@features/applyHashedFilters";
import { computeAvailableYears } from "@/utils/filters/@features/computeAvailableYears";
import { gropoHash } from "@/utils/hashs/micro-caged/gropoHash";

/**
 * Último mês COMPLETO do ano nos dados (a base é extraída no meio do mês: o último mês
 * costuma vir pela metade e a aba abria com variações absurdas, ex.: -86%). Se a data mais
 * recente não chega perto do fim do mês, usa o mês anterior.
 */
const ultimoMesCompleto = (rows: any[], campoData: string): string | undefined => {
  let max: Date | null = null;
  for (const r of rows) {
    const d = r[campoData] ? new Date(r[campoData]) : null;
    if (d && !isNaN(d.getTime()) && (!max || d > max)) max = d;
  }
  if (!max) return undefined;
  const mes = max.getUTCMonth() + 1;
  const diasNoMes = new Date(Date.UTC(max.getUTCFullYear(), mes, 0)).getUTCDate();
  const completo = max.getUTCDate() >= diasNoMes - 3;
  return String(completo || mes === 1 ? mes : mes - 1);
};

const comMesPadrao = (opcoes: any[], mes?: string) =>
  mes ? opcoes.map((f: any) => (f.label === "mes" ? { ...f, defaultOption: mes } : f)) : opcoes;

export class EmpresasDataService {
  private static instance: EmpresasDataService;

  private currentYear: string = "2024";

  private dataCache: Record<string, any> = {};

  private constructor() {}

  public static getInstance(): EmpresasDataService {
    if (!EmpresasDataService.instance) {
      EmpresasDataService.instance = new EmpresasDataService();
    }
    return EmpresasDataService.instance;
  }

  public setYear(year: string) {
    this.currentYear = year;
  }

  private getCacheKey(tab: string, filters: Record<string, any>): string {
    return `${tab}-${this.currentYear}-${JSON.stringify(filters.additionalFilters)}`;
  }

  // tab1
  private async fetchGeral(filters: any) {
    const empresasData = new EmpresasData(this.currentYear);
    const pastYear = `${+this.currentYear - 1}`;

    const [fetchData, fetchDataPast] = await Promise.all([
      empresasData.fetchProcessedEmpresasAtivasRecife(),
      new EmpresasData(pastYear).fetchProcessedEmpresasAtivasRecife().catch(() => []),
    ]);

    const allYears = await empresasData.fetchAllYearsEmpresasAtivasRecife();
    const filteredData = {
      ...applyGenericFilters(fetchData, filters),
      filteredDataSemMes: applyGenericFilters(fetchData, filters, ["mes"]).filteredData,
      // Ano anterior inteiro (sem filtro de mês) — usado para Janeiro "puxar" Dezembro do ano passado.
      filteredDataSemMesPast: applyGenericFilters(fetchDataPast, filters, ["mes"]).filteredData,
      yearsOptions: computeAvailableYears(allYears, (r: any) => r.Ano),
    };

    return {
      empresas: filteredData,
      id: "empresas-empresas-ativas-recife",
    };
  }

  // tab2
  private async fetchEmpresasAtivas(filters: any) {
    const empresasData = new EmpresasData(this.currentYear);
    const pastYear = `${+this.currentYear - 1}`;

    const [fetchData, fetchDataPast] = await Promise.all([
      empresasData.fetchProcessedEmpresasAtivasPorAno(),
      new EmpresasData(pastYear).fetchProcessedEmpresasAtivasPorAno().catch(() => []),
    ]);

    const allYears = await empresasData.fetchAllYearsEmpresasAtivas();
    const genericoAtivas = applyGenericFilters(fetchData, filters);
    const filteredData = {
      ...genericoAtivas,
      additionalFiltersOptions: comMesPadrao(genericoAtivas.additionalFiltersOptions, ultimoMesCompleto(fetchData, "data_abertura_empresa")),
      filteredDataSemMes: applyGenericFilters(fetchData, filters, ["mes"]).filteredData,
      // Ano anterior inteiro (sem filtro de mês) — usado pra comparar o mês atual com o
      // mesmo mês do ano passado ("Variação" e "Empresas Abertas anteriormente").
      filteredDataSemMesPast: applyGenericFilters(fetchDataPast, filters, ["mes"]).filteredData,
      yearsOptions: computeAvailableYears(allYears, (r: any) => r.Ano),
    };

    return {
      empresas: filteredData,
      id: "empresas-empresas-ativas",
    };
  }

  // tab3
  private async fetchEmpresasInativas(filters: any) {
    const empresasData = new EmpresasData(this.currentYear);
    const pastYear = `${+this.currentYear - 1}`;

    const [fetchData, fetchDataPast] = await Promise.all([
      empresasData.fetchProcessedEmpresasInativasPorAno(),
      new EmpresasData(pastYear).fetchProcessedEmpresasInativasPorAno().catch(() => []),
    ]);

    const allYears = await empresasData.fetchAllYearsEmpresasInativas();
    const genericoInativas = applyGenericFilters(fetchData, filters);
    const filteredData = {
      ...genericoInativas,
      additionalFiltersOptions: comMesPadrao(genericoInativas.additionalFiltersOptions, ultimoMesCompleto(fetchData, "data_encerramento")),
      filteredDataSemMes: applyGenericFilters(fetchData, filters, ["mes"]).filteredData,
      // Ano anterior inteiro (sem filtro de mês) — usado pra comparar o período atual com o
      // mesmo período do ano passado ("Ano Anterior" e "Variação").
      filteredDataSemMesPast: applyGenericFilters(fetchDataPast, filters, ["mes"]).filteredData,
      yearsOptions: computeAvailableYears(allYears, (r: any) => r.Ano),
    };

    return {
      empresas: filteredData,
      id: "empresas-empresas-inativas",
    };
  }

  // tab4
  private async fetchEmpresasAtivasInativas(filters: any) {
    const empresasData = new EmpresasData(this.currentYear);

    const fetchDataAtivas = await empresasData.fetchProcessedEmpresasAtivasPorAno()
    const fetchDataInativas = await empresasData.fetchProcessedEmpresasInativasPorAno()

    const [allYearsAtivas, allYearsInativas] = await Promise.all([
      empresasData.fetchAllYearsEmpresasAtivas(),
      empresasData.fetchAllYearsEmpresasInativas(),
    ]);

    const filteredDataAtivas = {
      ...applyGenericFilters(fetchDataAtivas, filters),
      filteredDataSemMes: applyGenericFilters(fetchDataAtivas, filters, ["mes"]).filteredData,
      yearsOptions: computeAvailableYears(allYearsAtivas, (r: any) => r.Ano),
    };
    const filteredDataInativas = {
      ...applyGenericFilters(fetchDataInativas, filters),
      filteredDataSemMes: applyGenericFilters(fetchDataInativas, filters, ["mes"]).filteredData,
      yearsOptions: computeAvailableYears(allYearsInativas, (r: any) => r.Ano),
    };

    return {
      empresas: {
        ativas: filteredDataAtivas,
        inativas: filteredDataInativas
      },
      id: "empresas-empresas-ativas-inativas",
    };
  }

  // tab5
    private async fetchEmpresasNaturezas(filters: any) {
      const empresasData = new EmpresasData(this.currentYear);
      const pastYear = `${+this.currentYear - 1}`;

      const [fetchData, fetchDataPast] = await Promise.all([
        empresasData.fetchProcessedNaturezas(),
        new EmpresasData(pastYear).fetchProcessedNaturezas().catch(() => []),
      ]);

      const allYears = await empresasData.fetchAllYearsNaturezas();
      const filteredData = { ...applyGenericFilters(fetchData, filters), yearsOptions: computeAvailableYears(allYears, (r: any) => r.Ano) };
      const filteredDataRawDataMunicipio = applyGenericFilters(fetchData, filters, ['Municipio']);
      const filteredDataRawDataMes = applyGenericFilters(fetchData, filters, ['mes']);
      // Ano anterior inteiro (sem filtro de mês) — usado pelos cards pra comparar o período
      // atual com o mesmo período do ano passado, em vez do "mês anterior" dentro do mesmo
      // ano filtrado (que sumia quando só um mês ficava nos dados filtrados).
      const filteredDataPastSemMes = applyGenericFilters(fetchDataPast, filters, ['mes']);

      return {
        empresas: {
          empresas: filteredData,
          rawData: {
            mes: filteredDataRawDataMes,
            municipio: filteredDataRawDataMunicipio
          },
          past: filteredDataPastSemMes,
        },
        id: "empresas-empresas-naturezas",
      };
  }

  // tab6 e tab7
  private async fetchEmpresasClasses(filters: any) {
   const empresasData = new EmpresasData(this.currentYear);
   const pastYear = `${+this.currentYear - 1}`;

      const [fetchData, fetchDataPast] = await Promise.all([
        empresasData.fetchProcessedClasses(),
        new EmpresasData(pastYear).fetchProcessedClasses().catch(() => []),
      ]);

      const allYears = await empresasData.fetchAllYearsClasses();
      const filteredData = { ...applyGenericFilters(fetchData, filters), yearsOptions: computeAvailableYears(allYears, (r: any) => r.Ano) };
      const filteredDataRawDataMunicipio = applyGenericFilters(fetchData, filters, ['Municipio']);
      const filteredDataRawDataMes = applyGenericFilters(fetchData, filters, ['mes']);
      // comparativo-empresas-classes builds its 'mes' breakdown from rawData.municipio (it needs
      // all municípios, not just the selected one) — but that skip list doesn't include 'mes',
      // so its line chart collapses to one point when a month is selected. This variant skips both.
      const filteredDataRawDataMunicipioSemMes = applyGenericFilters(fetchData, filters, ['Municipio', 'mes']);
      // Ano anterior inteiro (sem filtro de mês) — usado pelos cards da aba "empresas-classes"
      // pra comparar o período atual com o mesmo período do ano passado.
      const filteredDataPastSemMes = applyGenericFilters(fetchDataPast, filters, ['mes']);

      return {
        empresas: {
          empresas: filteredData,
          rawData: {
            mes: filteredDataRawDataMes,
            municipio: filteredDataRawDataMunicipio,
            municipioSemMes: filteredDataRawDataMunicipioSemMes,
          },
          past: filteredDataPastSemMes,
        },
        id: "empresas-empresas-classes",
      };
  }

  private async fetchEmpresasAbertasFechadas(filters: any) {
    const empresasData = new EmpresasData(this.currentYear);

    const fetchDataAbertas = await empresasData.fetchProcessedEmpresasAbertas() 
    const fetchDataFechadas = await empresasData.fetchProcessedEmpresasFechadas() 

    const [allYearsAbertas, allYearsFechadas] = await Promise.all([
      empresasData.fetchAllYearsAbertas(),
      empresasData.fetchAllYearsFechadas(),
    ]);

    // "Opção MEI" só existe nas fechadas: nas abertas é ignorado (senão elas zeram).
    const filteredDataAbertas = { ...applyGenericFilters(fetchDataAbertas, filters, ["Opção MEI"]), yearsOptions: computeAvailableYears(allYearsAbertas, (r: any) => r.Ano) };
    const filteredDataFechadas = { ...applyGenericFilters(fetchDataFechadas, filters), yearsOptions: computeAvailableYears(allYearsFechadas, (r: any) => r["Ano de Baixa"]) };
    const opcoesMei = filteredDataFechadas.additionalFiltersOptions.find((f) => f.label === "Opção MEI")?.options ?? [];
    filteredDataAbertas.additionalFiltersOptions = filteredDataAbertas.additionalFiltersOptions.map((f) =>
      f.label === "Opção MEI" ? { ...f, options: opcoesMei } : f
    );

    return {
      empresas: {
        ativas: filteredDataAbertas,
        inativas: filteredDataFechadas
      },
      rawData: {
        ativas: fetchDataAbertas,
        inativas: fetchDataFechadas
      },
      id: "empresas-empresas-abertas-fechadas",
    };
  }

  private async fetchEmpresasTempoAbertura(filters: any) {
    const empresasData = new EmpresasData(this.currentYear);

    // const fetchDataAbertas = await empresasData.fetchProcessedEmpresasAbertas() 
    // const fetchDataFechadas = await empresasData.fetchProcessedEmpresasFechadas() 
    const fetchData = await empresasData.fetchProcessedTempoMedio()
    const allYears = await empresasData.fetchAllYearsTempoMedio();

    // const filteredDataAbertas = applyGenericFilters(fetchDataAbertas, filters);
    // const filteredDataFechadas = applyGenericFilters(fetchDataFechadas, filters);
    const filteredData = { ...applyGenericFilters(fetchData, filters), yearsOptions: computeAvailableYears(allYears, (r: any) => r.Ano) };

    return {
      empresas: filteredData,
      rawData: fetchData,
      id: "empresas-empresas-tempo-abertura",
    };
  }



//   private async fetchGeral(filters: any) {
//     const filtersHashed = applyHashedFilters(filters, 'grupamento', 'seção', gropoHash)

//     const empresasData = new EmpresasDataService(this.currentYear);

//     const fetchData = await empresasData.fetchProcessedDataMicroCaged() 

//     const filteredData = applyGenericFilters(fetchData, filtersHashed, ['grupamento']);

//     return {
//       microCaged: filteredData,
//       id: "empregos-micro-caged",
//     };
//   }

//   private async fetchMedia(filters: any) {
//     const empresasData = new EmpresasDataService(this.currentYear);
//     const pastYear = `${+this.currentYear - 1}`

//     const [microCagedCur, microCagedPast] = await Promise.all([empresasData.fetchProcessedDataMicroCaged(), new EmpresasDataService(pastYear).fetchProcessedDataMicroCaged().catch(() => [])])

//     const filteredDataCur = applyGenericFilters(microCagedCur, filters)
//     const filteredDataPast = applyGenericFilters(microCagedPast, filters)

//     return {
//       microCaged: {
//         current: filteredDataCur,
//         past: filteredDataPast
//       },
//       id: "empregos-micro-caged-media",
//     };
//   }


  public async fetchDataForTab(tab: string, filters: Record<string, any>): Promise<any> {
    console.log('Tab ->', tab, tab === 'geral', filters)
    const cacheKey = this.getCacheKey(tab, filters);

    if (this.dataCache[cacheKey]) {
      return this.dataCache[cacheKey];
    }

    let data;
    if (tab === "geral") {
      data = await this.fetchGeral(filters);
    } else if (tab === "empresas-ativas") {
      data = await this.fetchEmpresasAtivas(filters);
    } else if (tab === "empresas-inativas") {
      data = await this.fetchEmpresasInativas(filters);
    } else if (tab === "empresas-ativas-inativas") {
      data = await this.fetchEmpresasAtivasInativas(filters);
    } else if (tab === "empresas-naturezas") {
      data = await this.fetchEmpresasNaturezas(filters);
    } else if (tab === "empresas-classes") {
      data = await this.fetchEmpresasClasses(filters);
    } else if (tab === "comparativo-empresas-classes") {
      data = await this.fetchEmpresasClasses(filters);
    } else if (tab === "empresas-abertas-fechadas") {
      data = await this.fetchEmpresasAbertasFechadas(filters);
    } else if (tab === "empresas-tempo-abertura") {
      data = await this.fetchEmpresasTempoAbertura(filters);
    } else {
      data = await this.fetchGeral(filters);
    }
    // fetchEmpresasAbertasFechadas
    this.dataCache[cacheKey] = data;
    return data;
  }

  public clearCache() {
    this.dataCache = {};
  }
}

export const empresasDataService = EmpresasDataService.getInstance();
