import { BalancaComercialData } from "@/@api/http/to-charts/bal_comercial/BalancaComercialData";
import type { BalancaGeralData } from "@/@types/observatorio/@data/balancaComercialData";
import { Filters } from "@/@types/observatorio/shared";
import { applyGenericFilters } from "@/utils/filters/@features/applyGenericFilters";
import { computeAvailableYears } from "@/utils/filters/@features/computeAvailableYears";

export class BalancaDataService {
  private static instance: BalancaDataService;

  private currentYear: string = "2024";

  private dataCache: Record<string, BalancaGeralData> = {};

  private constructor() {}

  public static getInstance(): BalancaDataService {
    if (!BalancaDataService.instance) {
      BalancaDataService.instance = new BalancaDataService();
    }
    return BalancaDataService.instance;
  }

  public setYear(year: string) {
    this.currentYear = year;
  }

  private getCacheKey(tab: string, filters: Filters): string {
    return `${tab}-${this.currentYear}-${JSON.stringify(filters.additionalFilters)}`;
  }

  private async fetchGeralData(filters: Filters): Promise<BalancaGeralData> {
    const balancaService = new BalancaComercialData(this.currentYear);

    const raw = await balancaService.fetchProcessedData();
    const allYears = await balancaService.fetchAllYearsData();

    const filtered = {
      ...applyGenericFilters(raw, filters),
      filteredDataSemMes: applyGenericFilters(raw, filters, ["Mês"]).filteredData,
      // Mesmo recorte no ano anterior (card "Total Negociado" da Balança Analítico).
      filteredDataPast: applyGenericFilters(
        allYears.filter((r: any) => Number(r.Ano) === Number(this.currentYear) - 1),
        filters
      ).filteredData,
      // Ano anterior sem o filtro de mês: janeiro compara com dezembro do ano passado.
      filteredDataPastSemMes: applyGenericFilters(
        allYears.filter((r: any) => Number(r.Ano) === Number(this.currentYear) - 1),
        filters,
        ["Mês"]
      ).filteredData,
      yearsOptions: computeAvailableYears(allYears, (r: any) => r.Ano),
    };

    return {
      geral: filtered,
      id: "balanca",
    };
  }

  public async fetchDataForTab(tab: string, filters: Filters): Promise<BalancaGeralData> {
    const cacheKey = this.getCacheKey(tab, filters);

    if (this.dataCache[cacheKey]) {
      return this.dataCache[cacheKey];
    }

    const data = await this.fetchGeralData(filters);
    this.dataCache[cacheKey] = data;
    return data;
  }

  public clearCache() {
    this.dataCache = {};
  }
}

export const balancaDataService = BalancaDataService.getInstance();
