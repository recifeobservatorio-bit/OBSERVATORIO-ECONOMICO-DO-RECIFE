import { AeroportoData } from "@/@api/http/to-charts/aeroporto/AeroportoData";
import { AenaAeroportoData, AeroportoDataResult, AnacAeroportoData } from "@/@types/observatorio/@data/aeroportoData";
import { Filters, Service } from "@/@types/observatorio/shared";
import { getRawData } from "@/utils/filters/@data/getRawData";
import { applyGenericFilters } from "@/utils/filters/@features/applyGenericFilters";
import { computeAvailableYears } from "@/utils/filters/@features/computeAvailableYears";

export class AeroportoDataService implements Service<AeroportoDataResult> {
  private static instance: AeroportoDataService;
  private currentYear: string = "2024";
  private dataCache: Record<string, AeroportoDataResult> = {};

  private constructor() {}

  public static getInstance(): AeroportoDataService {
    if (!AeroportoDataService.instance) {
      AeroportoDataService.instance = new AeroportoDataService();
    }
    return AeroportoDataService.instance;
  }

  public setYear(year: string) {
    this.currentYear = year;
  }

  private getCacheKey(tab: string, filters: Filters): string {
    return `${tab}-${this.currentYear}-${JSON.stringify(filters.additionalFilters)}`;
  }
  

  private async fetchAenaData(filters: Filters) {
    const aeroportoService = new AeroportoData(this.currentYear);
    const [passageiros, cargas] = await Promise.all([
      aeroportoService.fetchProcessedAenaPassageirosData(),
      aeroportoService.fetchProcessedAenaCargasData(),
    ]);

    const [rawDataPassageiros, rawDataCargas] = await Promise.all([
      getRawData({applyGenericFilters, service: aeroportoService, nameFunc:'fetchProcessedAenaPassageirosData', currentYear: this.currentYear, years: filters.years, keyName: 'Aeroporto', filters, lengthIgnore: 1}),
      getRawData({applyGenericFilters, service: aeroportoService, nameFunc:'fetchProcessedAenaCargasData', currentYear: this.currentYear, years: filters.years, keyName: 'Aeroporto', filters, lengthIgnore: 1})
    ]);

    const [passageirosAllYears, cargasAllYears] = await Promise.all([
      aeroportoService.fetchAllYearsAenaPassageiros(),
      aeroportoService.fetchAllYearsAenaCargas(),
    ]);

    const passageirosFiltered = {
      ...applyGenericFilters(passageiros, filters),
      rawDataPassageiros,
      filteredDataSemMes: applyGenericFilters(passageiros, filters, ["Mês"]).filteredData,
      yearsOptions: computeAvailableYears(passageirosAllYears, (r: any) => r.Ano),
    };
    // Classificação/Conexão/Tipo (embarque ou desembarque) só existem nos passageiros;
    // nas cargas esses filtros são ignorados (senão as cargas zeram).
    const soPassageiros = ["Classificacao da Viagem", "Escala", "Tipo"];
    const cargasGeneric = applyGenericFilters(cargas, filters, soPassageiros);
    const cargasFiltered = {
      ...cargasGeneric,
      // As opções desses filtros vêm só dos passageiros (o "Tipo" das cargas é outra coisa).
      additionalFiltersOptions: cargasGeneric.additionalFiltersOptions.filter((f) => !soPassageiros.includes(f.label)),
      rawDataCargas,
      filteredDataSemMes: applyGenericFilters(cargas, filters, ["Mês", ...soPassageiros]).filteredData,
      yearsOptions: computeAvailableYears(cargasAllYears, (r: any) => r.Ano),
    };

    // Cards de Ranking (como no Power BI): todos os aeroportos da AENA, com os mesmos
    // filtros de ano/mês/tipo, só sem o filtro de aeroporto.
    const rankingPassageiros = applyGenericFilters(passageiros, filters, ["Aeroporto"]).filteredData;
    const rankingCargas = applyGenericFilters(cargas, filters, ["Aeroporto", ...soPassageiros]).filteredData;

    return {
      passageiros: { ...passageirosFiltered, rankingData: rankingPassageiros },
      cargas: { ...cargasFiltered, rankingData: rankingCargas }, 
      id: 'aena' 
    } as AenaAeroportoData;
  }

  private async fetchAnacData(filters: Filters) {
    const aeroportoService = new AeroportoData(this.currentYear);
    const geral = await aeroportoService.fetchProcessedData();
    const rawData = await getRawData({applyGenericFilters, service: aeroportoService, nameFunc:'fetchProcessedData', currentYear: this.currentYear, years: filters.years, keyName: 'AEROPORTO NOME', filters, lengthIgnore: 1})
    const geralAllYears = await aeroportoService.fetchAllYearsAnac();
    const geralFiltered = {
      ...applyGenericFilters(geral, filters),
      rawData,
      filteredDataSemMes: applyGenericFilters(geral, filters, ["MÊS"]).filteredData,
      // Card "Ranking" da aba Geral: todos os aeroportos (ignora o filtro de local),
      // mas com os mesmos Mês / Natureza / Grupo de voo.
      dataRanking: applyGenericFilters(geral, filters, ["AEROPORTO NOME", "AEROPORTO UF", "AEROPORTO REGIÃO"]).filteredData,
      yearsOptions: computeAvailableYears(geralAllYears, (r: any) => r.ANO),
    };

    console.log('FetchAeroporto', geralFiltered)

    return { 
      geral: geralFiltered, 
      id: 'anac' 
    } as AnacAeroportoData;
  }

  public async fetchDataForTab(tab: string, filters: Filters) {
    // Agora usamos getCacheKey que recebe (tab, filters)
    const cacheKey = this.getCacheKey(tab, filters);
  
    // Se já existe no cache com as mesmas seleções:
    if (this.dataCache[cacheKey]) {
      return this.dataCache[cacheKey];
    }
  
    let data;
    if (tab === "aena") {
      data = await this.fetchAenaData(filters);
    } else {
      data = await this.fetchAnacData(filters);
    }
  
    this.dataCache[cacheKey] = data;
    return data;
  }
}

export const aeroportoDataService = AeroportoDataService.getInstance();
