"use client";

import { usePathname, useSearchParams } from "next/navigation";
import React, {
  createContext,
  useState,
  useContext,
  ReactNode,
  useEffect,
  useRef,
} from "react";

import { HiddenChart, DashboardContextProps, DashboardData  } from "@/@types/observatorio/context";
import { Filters, AdditionalFilter } from "@/@types/observatorio/shared";
import { getFiltersForRoute } from "@/utils/filters/@features/getFiltersForRoute";
import { getServiceForRoute } from "@/utils/filters/@features/getServiceForRoute";
import { clearChartSnapshots } from "@/utils/filters/@global/chartEmphasis";
import { pickLatestMonth } from "@/utils/filters/@global/latestMonth";
import { resolveFilterTarget } from "@/utils/filters/@global/resolveFilterTarget";

const DashboardContext = createContext<DashboardContextProps<unknown> | undefined>(undefined);

/** Quantos valores de filtro o usuário pode ter ativos por clique em gráfico, por aba. */
export const MAX_CHART_PICKS_PER_TAB = 2;

type ChartPick = { label: string; option: string };



export const DashboardProvider = ({ children }: { children: ReactNode }) => {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [filters, setFilters] = useState<Filters>({} as Filters);
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [hiddenCharts, setHiddenCharts] = useState<HiddenChart[]>([]);

  const prevFiltersRef = useRef<Filters | null>(null); // armazenar os filtros anteriores
  // Valores de filtro escolhidos clicando em gráficos nesta aba, do mais antigo pro mais novo.
  const chartPicksRef = useRef<ChartPick[]>([]);
  // Número da busca mais recente. Uma resposta que chega depois de outra busca ter começado
  // (troca rápida de aba/filtro) é descartada, senão os dados da aba antiga sobrescrevem os da nova.
  const requestIdRef = useRef(0);

  // Função para buscar os dados com base nos filtros
  // allowMonthDefault: só no primeiro carregamento da aba — escolhe o último mês com dados,
  // como o Power BI. Depois disso o mês fica como o usuário deixar (inclusive "Tudo").
  const fetchData = async (filtersToUse: Filters, allowYearFix = true, allowMonthDefault = false): Promise<void> => {
    const requestId = ++requestIdRef.current;
    const isStale = () => requestId !== requestIdRef.current;
    setIsLoading(true);

    try {
      const tab = searchParams.get("tab") || 'geral';
      const service = getServiceForRoute(pathname, tab);

      if (!service) {
        console.warn("Nenhum serviço encontrado para essa rota/tab.");
        setData(null);
        return;
      }

      const year = filtersToUse?.year ?? filtersToUse?.years?.[filtersToUse.years.length - 1];

      if (year) {
        service.setYear(year);
      }

      const fetched: any = await service.fetchDataForTab(tab, filtersToUse); // Aqui era DashboardData tipado

      if (isStale()) return;

      // Anos realmente disponíveis nos dados, calculados pelo service (mesmo padrão do
      // additionalFiltersOptions abaixo) — substitui a lista estática do config assim que
      // os dados chegam, sem exigir editar código quando um ano novo é publicado.
      const dynamicYears: string[] | undefined = Object.keys(fetched)
        .filter((key) => key !== "id")
        .map((key) => {
          if (fetched?.[key]?.yearsOptions) return fetched[key].yearsOptions;
          if (fetched?.[key] && typeof fetched[key] === "object") {
            return Object.keys(fetched[key]).map((keyInter) => fetched[key][keyInter]?.yearsOptions);
          }
          return undefined;
        })
        .flat(Infinity)
        .filter((val): val is string[] => Array.isArray(val) && val.length > 0)[0];

      // Ano pedido não existe nos dados: busca de novo já com o último ano disponível,
      // senão o filtro mostraria um ano e os gráficos seriam de outro.
      if (allowYearFix && year && dynamicYears?.length && !dynamicYears.includes(year)) {
        const fixedYear = dynamicYears[dynamicYears.length - 1];
        const corrected = { ...filtersToUse, years: dynamicYears, year: fixedYear };
        setFilters((prev) => ({ ...prev, years: dynamicYears, year: fixedYear }));
        return fetchData(corrected, false, allowMonthDefault);
      }

      setData(fetched);

      // Atualiza os filtros apenas se additionalFiltersOptions existirem
      // antigo feio bosta
      // const newAdditional = fetched?.[Object.keys(fetched)[0]]?.additionalFiltersOptions || [];
      
      // Bases do ano anterior ("past", "Past"...) não entram nas opções: senão o filtro de
      // mês mostrava meses que o ano escolhido não tem (ex.: dezembro em 2026).
      const ehPassado = (k: string) => /past/i.test(k);
      const newAdditional: AdditionalFilter[] = Object.values(Object.keys(fetched).filter((key) => key != 'id' && !ehPassado(key)).map((key) => {
        if (fetched?.[key]?.additionalFiltersOptions) {
         return fetched[key].additionalFiltersOptions
        } else {
         return Object.keys(fetched[key]).filter((keyInter) => !ehPassado(keyInter)).map((keyInter) => fetched[key][keyInter]?.additionalFiltersOptions)
        }
       }).flat(Infinity).filter((val) => val != undefined).reduce((acc, curr) => {
        const { label, ...rest } = curr;
    
        if (!acc[label]) {
          acc[label] = { label };
        }
    
        for (const key in rest) {
          const value = rest[key];
    
          if (Array.isArray(value)) {
            if (!Array.isArray(acc[label][key])) {
              acc[label][key] = [];
            }
    
            acc[label][key].push(...value);
            acc[label][key] = [...new Set(acc[label][key])]; // remover duplicatas
          } else {
            // Se não for array, só atribui se ainda não tiver sido atribuído
            if (!(key in acc[label])) {
              acc[label][key] = value;
            }
          }
        }
    
        return acc;
      }, {}))

      if (newAdditional.length) {
        setFilters((prev) => {
          // ao invés de fazer uma comparação com base nos additionalfiltes, vmaos colocar um campo chamado id ou key e a partir disso fazer a comparação, se for diferente fazemos um novo fetch
          const merged = newAdditional.map((newF: AdditionalFilter) => {
            const oldF = prev.additionalFilters?.find(
              (o: AdditionalFilter) => o.label === newF.label
            );
            if (!oldF) {
              return { ...newF, selected: newF.selected || [] };
            }
            // substitui options, mas preserva oldF.selected
            return {
              ...newF,
              selected: oldF.selected || [],
            };
          });
          return { ...prev, additionalFilters: merged };
        });
      }

      // Abre no último mês com dados (Power BI). Busca de novo já com o mês escolhido.
      if (allowMonthDefault) {
        const ultimo = pickLatestMonth(newAdditional, filtersToUse);
        if (ultimo) {
          const merged = newAdditional.map((n: AdditionalFilter) => {
            const old = filtersToUse.additionalFilters?.find((o: AdditionalFilter) => o.label === n.label);
            const selected = n.label === ultimo.label ? [ultimo.option] : old?.selected || [];
            return { ...n, selected };
          });
          const years = dynamicYears?.length ? dynamicYears : filtersToUse.years;
          const comMes: Filters = {
            ...filtersToUse,
            years,
            year: filtersToUse.year ?? years?.[years.length - 1],
            additionalFilters: merged,
          };
          setFilters(comMes);
          return fetchData(comMes, false, false);
        }
      }

      if (dynamicYears?.length) {
        setFilters((prev) => {
          const currentYear = prev.year ?? prev.years?.[prev.years.length - 1];
          const yearStillValid = currentYear && dynamicYears.includes(currentYear);
          return {
            ...prev,
            years: dynamicYears,
            year: yearStillValid ? currentYear : dynamicYears[dynamicYears.length - 1],
          };
        });
      }
    } catch (error) {
      if (isStale()) return;
      console.error("Erro ao carregar dados:", error);
      setData(null);
    } finally {
      // Só a busca mais recente desliga o "carregando".
      if (!isStale()) setIsLoading(false);
    }
  };

  const applyFilters = async (newFilters: Filters) => {
    if (JSON.stringify(filters) !== JSON.stringify(newFilters)) {
      setFilters(newFilters);
      await fetchData(newFilters);
    }
  };

  const resetFilters = () => {
    chartPicksRef.current = [];
    const tab = searchParams.get("tab") || "geral"; // Pega o valor do parâmetro 'tab' ou define como 'geral'
    let baseFilters = getFiltersForRoute(pathname, tab) as Filters;
  
    const hasAllowMultipleFalse = filters.additionalFilters?.some((f: AdditionalFilter) =>
      f.allowMultiple === false && !["Mes", "Mês", "MES", "MÊS"].includes(f.label)
    );
  
    // Se existirem filtros adicionais
    if (baseFilters.additionalFilters) {
      // Se não tiver filtros com allowMultiple = false
      if (hasAllowMultipleFalse) {
        baseFilters = {
          ...baseFilters,
          additionalFilters: baseFilters.additionalFilters, // Preserva os filtros
        };
      } else {
        // Se tiver filtros com allowMultiple = false, limpa as seleções
        baseFilters = {
          ...baseFilters,
          additionalFilters: baseFilters.additionalFilters.map((f: AdditionalFilter) => ({
            ...f,
            selected: f.keepOnReset ? f.selected : [], // Limpa as seleções (menos as de keepOnReset)
          })),
        };
      }
    }
  
    // Aplica os filtros modificados
    applyFilters(baseFilters);
  };
  

  const toggleFilterValue = (value: string, opts?: { filterLabel?: string; hint?: string }): boolean => {
    const additional = filters.additionalFilters ?? [];
    const target = resolveFilterTarget(value, additional, opts);
    if (!target) {
      // Ano não é um filtro adicional (vive em filters.year), então tem caminho próprio.
      // Sempre um ano selecionado: clicar troca, e clicar no atual não faz nada.
      if (!opts?.filterLabel && filters.years?.includes(String(value))) {
        if (String(value) !== filters.year) void applyFilters({ ...filters, year: String(value) });
        return true;
      }
      return false;
    }

    const { filter, option } = target;
    const isSelected = !!filter.selected?.includes(option);

    // Filtro de seleção única (ex.: mês) sempre tem exatamente um valor: clicar troca, e clicar
    // no já selecionado não faz nada (não dá pra "desmarcar" — quem limpa é o botão do Navbar).
    // Fica fora do limite de cliques por aba, que é para filtros exploratórios.
    if (filter.allowMultiple === false) {
      if (!isSelected) {
        void applyFilters({
          ...filters,
          additionalFilters: additional.map((f) => (f.label === filter.label ? { ...f, selected: [option] } : f)),
        });
      }
      return true;
    }

    const nextSelected = new Map<string, string[]>(additional.map((f) => [f.label, [...(f.selected ?? [])]]));
    // Descarta cliques antigos que o usuário já desfez por outro caminho (Navbar).
    let picks = chartPicksRef.current.filter((p) => nextSelected.get(p.label)?.includes(p.option));

    if (isSelected) {
      nextSelected.set(filter.label, nextSelected.get(filter.label)!.filter((o) => o !== option));
      picks = picks.filter((p) => !(p.label === filter.label && p.option === option));
    } else {
      nextSelected.set(filter.label, [...nextSelected.get(filter.label)!, option]);
      picks.push({ label: filter.label, option });
      // Passou do limite: o clique mais antigo sai do filtro.
      while (picks.length > MAX_CHART_PICKS_PER_TAB) {
        const oldest = picks.shift()!;
        nextSelected.set(oldest.label, nextSelected.get(oldest.label)!.filter((o) => o !== oldest.option));
      }
    }

    chartPicksRef.current = picks;
    void applyFilters({
      ...filters,
      additionalFilters: additional.map((f) => ({ ...f, selected: nextSelected.get(f.label)! })),
    });
    return true;
  };

  // PARA GERENCIAR OS GRÁFICOS ESCONDIDOS

  const addHiddenChart = (chart: HiddenChart) => {
    setHiddenCharts(prev => [...prev, chart]);
  };

  const removeHiddenChart = (id: string) => {
    setHiddenCharts(prev => prev.filter(c => c.id !== id));
  };


  useEffect(() => {
    const tab = searchParams.get("tab") || "geral";
    const baseFilters = getFiltersForRoute(pathname, tab) as Filters;
    
    // Se os filtros não mudaram, não faz nada
    // ao invés de fazer uma comparação com base nos additionalfiltes, vmaos colocar um campo chamado id ou key e a partir disso fazer a comparação, se for diferente fazemos um novo fetch
    if (JSON.stringify(prevFiltersRef.current) === JSON.stringify(baseFilters)) {
      return;
    }
    setData(null);
    chartPicksRef.current = [];
    clearChartSnapshots();
    console.log("🔵 Filtros mudaram, chamando fetchData...");
    prevFiltersRef.current = baseFilters;
    setFilters(baseFilters);
    fetchData(baseFilters, true, true);
  }, [pathname, searchParams]);


  return (
    <DashboardContext.Provider value={{ 
      filters, 
      data, 
      isLoading, 
      applyFilters, 
      resetFilters,
      toggleFilterValue,
      setData,
      hiddenCharts,
      addHiddenChart,
      removeHiddenChart
    }}>
      {children}
    </DashboardContext.Provider>
  );
};

/** Como useDashboard, mas devolve undefined fora do DashboardProvider em vez de lançar erro. */
export const useOptionalDashboard = () => useContext(DashboardContext);

export const useDashboard = () => {
  const context = useContext(DashboardContext);
  if (!context) {
    throw new Error("useDashboard deve ser usado dentro de um DashboardProvider");
  }
  return context;
};
