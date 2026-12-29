import { PortoData } from "@/@api/http/to-charts/porto/PortoData";
import { PortoGeralData, PortoDataResult, PortoPassageirosData, PortoPassageirosResult } from "@/@types/observatorio/@data/portoData";
import { Filters } from "@/@types/observatorio/shared";
import { applyGenericFilters } from "@/utils/filters/@features/applyGenericFilters";
import { computeAvailableYears } from "@/utils/filters/@features/computeAvailableYears";

export class PortoDataService {
  private static instance: PortoDataService;
  private currentYear: string = "2024";
  private dataCache: Record<string, PortoDataResult> = {};

  private constructor() {}

  public static getInstance(): PortoDataService {
    if (!PortoDataService.instance) {
      PortoDataService.instance = new PortoDataService();
    }
    return PortoDataService.instance;
  }

  public setYear(year: string) {
    this.currentYear = year;
  }

  private getCacheKey(tab: string, filters: Filters): string {
    return `${tab}-${this.currentYear}-${JSON.stringify(filters)}`;
  }

  private async fetchPortoData(filters: Filters) {
    try {
      const portoData = new PortoData(this.currentYear);
      const pastYear = `${+this.currentYear - 1}`;

      const [
        atracacao,
        carga,
        origemDictionary,
        destinoDictionary,
        mercadoriaDictionary,
        coords,
        coordsPast,
        atracacaoAllYears,
      ] = await Promise.all([
        portoData.fetchAtracacaoPorAno(),
        portoData.fetchCargaPorAno(),
        portoData.fetchOrigemDictionary(),
        portoData.fetchDestinoDictionary(),
        portoData.fetchMercadoriaDictionary(),
        portoData.fetchCoordinates(),
        new PortoData(pastYear).fetchCoordinates().catch(() => []),
        portoData.fetchAtracacaoAllYears(),
      ]);

      // "Ação" e "Produto" são colunas das CARGAS (não das atracações): ficam fora do
      // filtro genérico das atracações e são aplicados direto nas cargas.
      const CARGA_LABELS = ["Ação", "Produto"];
      const sel = (label: string) => filters?.additionalFilters.find((f) => f.label === label)?.selected ?? [];
      const acoesSel = sel("Ação");
      const produtosSel = sel("Produto");
      // Mesmo nome de produto dos gráficos (getPortoProductNameByCode).
      const nomeProduto = new Map(
        (mercadoriaDictionary as any[]).map((m) => [
          String(m.CDMercadoria),
          m["Nomenclatura Simplificada Mercadoria"] || m.Mercadoria,
        ])
      );
      const cargaOk = (item: any) =>
        (!acoesSel.length || acoesSel.includes(String(item["Ação"]))) &&
        (!produtosSel.length || produtosSel.includes(nomeProduto.get(String(item.CDMercadoria))));

      const atracacaoGeneric = applyGenericFilters(atracacao, filters, CARGA_LABELS);
      // Opções de Ação/Produto tiradas das cargas do ano (as atracações não têm essas colunas).
      const idsDoAno = new Set(atracacao.map((a) => a.IDAtracacao));
      const cargasDoAno = (carga as any[]).filter((c) => idsDoAno.has(c.IDAtracacao) && c["FlagMCOperacaoCarga"]);
      const opcoesCarga: Record<string, string[]> = {
        "Ação": Array.from(new Set(cargasDoAno.map((c) => c["Ação"]).filter(Boolean).map(String))).sort(),
        "Produto": Array.from(
          new Set(cargasDoAno.map((c) => nomeProduto.get(String(c.CDMercadoria))).filter(Boolean) as string[])
        ).sort((a, b) => a.localeCompare(b, "pt-BR")),
      };
      const atracacaoFiltered = {
        ...atracacaoGeneric,
        additionalFiltersOptions: atracacaoGeneric.additionalFiltersOptions.map((f) =>
          opcoesCarga[f.label] ? { ...f, options: opcoesCarga[f.label] } : f
        ),
        yearsOptions: computeAvailableYears(atracacaoAllYears, (r: any) => r.Ano),
      };
      const atracacaoIds = new Set(atracacaoFiltered.filteredData.map((atracacao) => atracacao.IDAtracacao));

      const cargaFiltered = carga.filter(
        (item) => atracacaoIds.has(item.IDAtracacao) && item['FlagMCOperacaoCarga'] && cargaOk(item)
      );

      // Mesmo recorte, ignorando o filtro de Mes — usado só pelos gráficos de linha
      // (CargasAno/OperacaoCargasAno), senão a linha vira um ponto só quando um mês é
      // selecionado. Continua respeitando Porto Atracação/Município/SGUF/Ação.
      const atracacaoSemMesFiltered = applyGenericFilters(atracacao, filters, ["Mes", ...CARGA_LABELS]);
      const atracacaoSemMesIds = new Set(atracacaoSemMesFiltered.filteredData.map((atracacao) => atracacao.IDAtracacao));
      const cargaSemMesFiltered = carga.filter(
        (item) => atracacaoSemMesIds.has(item.IDAtracacao) && item['FlagMCOperacaoCarga'] && cargaOk(item)
      );

      // Porto Comparativo: respeita Mês/Ação/Produto, mas não Município/Estado/Porto — senão o
      // porto comparado sumiria junto com o filtro.
      const atracacaoComparativo = applyGenericFilters(atracacao, filters, [
        "Município", "SGUF", "Porto Atracação", ...CARGA_LABELS,
      ]).filteredData;
      const comparativoIds = new Set(atracacaoComparativo.map((a) => a.IDAtracacao));
      const cargaComparativo = carga.filter(
        (item) => comparativoIds.has(item.IDAtracacao) && item['FlagMCOperacaoCarga'] && cargaOk(item)
      );
      const idsComCarga = new Set((carga as any[]).map((c) => c.IDAtracacao));
      // A base de cargas só cobre os portos de Pernambuco: oferecer os demais abria tudo zerado.
      const portosComCarga = Array.from(
        new Set(atracacaoAllYears.filter((a: any) => idsComCarga.has(a.IDAtracacao)).map((a: any) => String(a["Porto Atracação"])))
      ).sort((a, b) => a.localeCompare(b, "pt-BR"));

      const portosSelected = filters?.additionalFilters.find((item) => item.label === "Porto Atracação")?.selected ?? [];

      // Mesmo recorte de atracacaoSemMes, mas sem filtro de ano — série histórica completa,
      // usada pelo modo "Ano" do toggle Mês/Ano (CargasAno/OperacaoCargasAno).
      const atracacaoPorAnoFiltered = applyGenericFilters(atracacaoAllYears, filters, ["Mes", ...CARGA_LABELS]);
      const atracacaoPorAnoIds = new Set(atracacaoPorAnoFiltered.filteredData.map((atracacao) => atracacao.IDAtracacao));
      const cargaPorAno = carga.filter(
        (item) => atracacaoPorAnoIds.has(item.IDAtracacao) && item['FlagMCOperacaoCarga'] && cargaOk(item)
      );

      return {
        atracacao: atracacaoFiltered,
        carga: cargaFiltered,
        atracacaoSemMes: atracacaoSemMesFiltered.filteredData,
        cargaSemMes: cargaSemMesFiltered,
        atracacaoPorAno: atracacaoPorAnoFiltered.filteredData,
        cargaPorAno,
        rawData: { atracacao: atracacaoComparativo, carga: cargaComparativo },
        portosComCarga,
        dictionaries: {
          origem: origemDictionary,
          destino: destinoDictionary,
          mercado: mercadoriaDictionary,
        },
        coords: [
          coords,
          (filters.additionalFilters.find((item) => item.label === "Mes")?.selected ?? []).map(Number)
        ],
        charts: {
          months: {
            past: [pastYear, coordsPast.filter((coord) => portosSelected?.includes(coord['Porto Atracação']))],
            current: [this.currentYear, coords.filter((coord) => portosSelected?.includes(coord['Porto Atracação']))] 
          }
        },
        id: "porto"
      } as PortoGeralData;
    } catch (error) {
      console.error("Erro ao buscar dados de porto:", error);
      throw error;
    }
  }

  private async fetchPortoPassageirosData(filters: Filters) {
    const pastYear = `${+this.currentYear - 1}`;
    const [passageirosCur, passageirosPast, passageirosAllYears] = await Promise.allSettled([
      new PortoData(this.currentYear).fetchPassageirosPorAno(),
      new PortoData(pastYear).fetchPassageirosPorAno().catch(() => []),
      new PortoData(this.currentYear).fetchPassageirosAllYears(),
    ]);

    const passageirosCurFiltered = {
      ...applyGenericFilters(passageirosCur.status === 'fulfilled' ? passageirosCur.value : [], filters),
      yearsOptions: computeAvailableYears(
        passageirosAllYears.status === 'fulfilled' ? passageirosAllYears.value : [],
        (r: any) => r.Ano
      ),
    };
    const passageirosPastFiltered = applyGenericFilters(passageirosPast.status === 'fulfilled' ? passageirosPast.value : [], filters);
    // Série histórica completa (todos os anos) — usada pelo modo "Ano" do toggle Mês/Ano
    const passageirosPorAnoFiltered = applyGenericFilters(passageirosAllYears.status === 'fulfilled' ? passageirosAllYears.value : [], filters);

    // Mesmo recorte, ignorando o filtro de Mes — usado só pelos gráficos de linha
    // (PassageirosPortoAno/PassageirosVariacaoPortoAno), senão a linha vira um ponto só
    // quando um mês é selecionado.
    const passageirosCurSemMes = applyGenericFilters(passageirosCur.status === 'fulfilled' ? passageirosCur.value : [], filters, ["Mes"]).filteredData;
    const passageirosPastSemMes = applyGenericFilters(passageirosPast.status === 'fulfilled' ? passageirosPast.value : [], filters, ["Mes"]).filteredData;

    return {
      passageiros: {
        current: passageirosCurFiltered,
        past: passageirosPastFiltered,
        currentSemMes: passageirosCurSemMes,
        pastSemMes: passageirosPastSemMes,
        porAno: passageirosPorAnoFiltered.filteredData,
      },
      id: "porto-passageiros"
    } as PortoPassageirosResult;
  }

  public async fetchDataForTab(tab: string, filters: Filters) {
    const cacheKey = this.getCacheKey(tab, filters);

    if (this.dataCache[cacheKey]) {
      return this.dataCache[cacheKey];
    }

    let data;
    if (tab === "passageiro") {
      data = await this.fetchPortoPassageirosData(filters);
    } else {
      data = await this.fetchPortoData(filters);
    }

    this.dataCache[cacheKey] = data;
    return data;
  }
}


export const portoDataService = PortoDataService.getInstance();
