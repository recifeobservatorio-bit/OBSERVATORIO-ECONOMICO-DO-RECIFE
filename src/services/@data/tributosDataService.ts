import { fetchItbiRaw } from "@/@api/http/to-charts/tributos/ItbiData";
import { fetchIptuResumo, fetchIptuAmostra } from "@/@api/http/to-charts/tributos/IptuData";
import { Filters } from "@/@types/observatorio/shared";
import { computeAvailableYears } from "@/utils/filters/@features/computeAvailableYears";
import { ultimoMesCompleto } from "@/utils/filters/@global/latestMonth";
import { formatBairroLabel } from "@/utils/formatters/@global/formatBairroLabel";

const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

function parseDecimal(v: any): number {
  if (v == null) return NaN;
  const n = parseFloat(String(v).replace(",", "."));
  return isNaN(n) ? NaN : n;
}

function median(arr: number[]) {
  const valid = arr.filter((v) => !isNaN(v));
  if (!valid.length) return 0;
  const sorted = [...valid].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function simplificarTipoConstrucao(tipo: string): string {
  if (tipo.startsWith("Apartamento")) return "Apartamento";
  if (tipo.startsWith("Sala")) return "Sala";
  if (tipo.startsWith("Loja")) return "Loja";
  return tipo;
}

function groupBy<T>(arr: T[], key: (r: T) => string | null | undefined): Record<string, T[]> {
  return arr.reduce((acc: any, r) => {
    const k = key(r) ?? "Não informado";
    if (!acc[k]) acc[k] = [];
    acc[k].push(r);
    return acc;
  }, {});
}

function formatDateBR(d: any) {
  const date = d instanceof Date ? d : new Date(d);
  return isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

// ---------- ITBI (dados reais, granularidade mensal a partir de data_transacao) ----------

function getItbiMonth(row: any) {
  // data_transacao vem como meia-noite UTC; usar getMonth() local (GMT-3) empurra os
  // registros do dia 1 de cada mês pro mês anterior. UTC evita esse deslocamento.
  return new Date(row.data_transacao).getUTCMonth();
}

function getItbiFilters(filters: Filters) {
  const get = (label: string) => filters.additionalFilters?.find((f) => f.label === label)?.selected ?? [];
  return {
    year: filters.year ?? filters.years?.[filters.years.length - 1] ?? "2025",
    meses: get("MÊS"),
    bairros: get("BAIRRO"),
    construcoes: get("TIPO DE CONSTRUÇÃO"),
    usos: get("USO DO IMÓVEL"),
    logradouros: get("LOGRADOURO"),
    zonas: get("ZONA"),
    tiposImovel: get("TIPO DE IMÓVEL"),
  };
}

function applyItbiFilters(rows: any[], f: ReturnType<typeof getItbiFilters>, yearOverride?: string, allYears = false) {
  const year = yearOverride ?? f.year;
  return rows.filter((r) => {
    // allYears: ignora o filtro de ano pra trazer a série histórica completa (linhas).
    if (!allYears && String(r.ano) !== String(year)) return false;
    if (f.meses.length && !f.meses.includes(String(getItbiMonth(r) + 1).padStart(2, "0"))) return false;
    if (f.bairros.length && !f.bairros.includes(r.bairro)) return false;
    if (f.construcoes.length && !f.construcoes.includes(r.tipo_construcao)) return false;
    if (f.usos.length && !f.usos.includes(r.tipo_ocupacao)) return false;
    if (f.logradouros.length && !f.logradouros.includes(r.logradouro)) return false;
    if (f.zonas.length && !f.zonas.includes(r.zona)) return false;
    if (f.tiposImovel.length && !f.tiposImovel.includes(r.tipo_imovel)) return false;
    return true;
  });
}

// Série histórica completa, um ponto por mês de cada ano ("Jan/2023" ...), como a
// "Variação Mensal do IPCA" — a barra de período do LineChart substitui o toggle Mês/Ano.
function porMesAno(rows: any[], valor: (rs: any[]) => number) {
  const byKey = groupBy(rows, (r) => `${r.ano}-${String(getItbiMonth(r)).padStart(2, "0")}`);
  return Object.keys(byKey)
    .sort()
    .map((key) => {
      const [ano, mes] = key.split("-");
      return { mes: `${MESES[Number(mes)]}/${ano}`, valor: valor(byKey[key]) };
    });
}

function processItbiContribuintes(rows: any[], prevYearRows: any[], year: string, rowsPorAno: any[] = rows, ultimoMes = 11) {
  const totalAtual = rows.length;
  const totalAnterior = prevYearRows.length;
  const variacao = totalAnterior ? parseFloat((((totalAtual - totalAnterior) / totalAnterior) * 100).toFixed(2)) : 0;

  const cards = [
    { title: "Total de transações", value: totalAtual },
    { title: "Total no ano anterior", value: totalAnterior },
    { title: "Variação", value: variacao },
  ];

  // Tabela mês a mês do ano: ignora o filtro de MÊS (com ele, os outros meses apareciam zerados).
  const byMonth = groupBy(rowsPorAno.filter((r) => String(r.ano) === String(year)), (r) => String(getItbiMonth(r)));
  const byMonthPrev = groupBy(rowsPorAno.filter((r) => Number(r.ano) === Number(year) - 1), (r) => String(getItbiMonth(r)));

  // Todos os anos, mês a mês, ignorando o filtro de MÊS e de ano.
  const linhaTransmissoes = porMesAno(rowsPorAno, (rs) => rs.length).map(({ mes, valor }) => ({ mes, quantidade: valor }));

  const tabelaAnual = MESES.slice(0, ultimoMes + 1).map((mes, i) => {
    const total = byMonth[i]?.length ?? 0;
    const anoAnterior = byMonthPrev[i]?.length ?? 0;
    const variacaoMes = anoAnterior ? parseFloat((((total - anoAnterior) / anoAnterior) * 100).toFixed(2)) : 0;
    return { ano: year, mes, total, anoAnterior, variacao: variacaoMes };
  });

  const porBairro = Object.entries(groupBy(rows, (r) => r.bairro))
    .map(([bairro, rs]) => ({ bairro: formatBairroLabel(bairro), quantidade: rs.length }))
    .sort((a, b) => b.quantidade - a.quantidade);

  const porZona = Object.entries(groupBy(rows, (r) => r.zona))
    .map(([zona, rs]) => ({ zona, quantidade: rs.length }))
    .sort((a, b) => b.quantidade - a.quantidade);

  const porConstrucao = Object.entries(groupBy(rows, (r) => r.tipo_construcao && simplificarTipoConstrucao(r.tipo_construcao)))
    .map(([tipo, rs]) => ({ tipo, quantidade: rs.length }))
    .sort((a, b) => b.quantidade - a.quantidade);

  const porUso = Object.entries(groupBy(rows, (r) => r.tipo_ocupacao)).map(([uso, rs]) => ({ uso, quantidade: rs.length }));

  return { cards, linhaTransmissoes, tabelaAnual, porBairro, porZona, porConstrucao, porUso };
}

function processItbiAvaliacoes(rows: any[], rowsPorAno: any[] = rows) {
  const valores = rows.map((r) => parseDecimal(r.valor_avaliacao)).filter((v) => !isNaN(v));
  const maior = valores.length ? Math.max(...valores) : 0;
  const valorMedio = median(valores);

  const cards = [
    { title: "Maior avaliação", value: parseFloat(maior.toFixed(2)) },
    { title: "Valor médio (mediana)", value: parseFloat(valorMedio.toFixed(2)) },
    { title: "Total de transações", value: rows.length },
    // "Total Negociado" do Power BI: soma dos valores de avaliação do recorte.
    { title: "Total negociado", value: parseFloat(valores.reduce((s, v) => s + v, 0).toFixed(2)) },
  ];

  // Todos os anos, mês a mês, ignorando o filtro de MÊS e de ano.
  const medianaAvaliacoes = porMesAno(rowsPorAno, (rs) =>
    parseFloat(median(rs.map((r: any) => parseDecimal(r.valor_avaliacao))).toFixed(2))
  ).map(({ mes, valor }) => ({ mes, mediana: valor }));

  // Amostra das transações mais recentes (a tabela renderiza tudo no cliente, então não manda o dataset inteiro)
  const tabelaTransacoes = [...rows]
    .sort((a, b) => new Date(b.data_transacao).getTime() - new Date(a.data_transacao).getTime())
    .slice(0, 50)
    .map((r) => ({
      data: formatDateBR(r.data_transacao),
      logradouro: r.logradouro,
      numero: r.numero,
      bairro: r.bairro,
      tipoImovel: r.tipo_imovel,
      valorAvaliacao: parseDecimal(r.valor_avaliacao),
    }));

  const medianaPorBairro = Object.entries(groupBy(rows, (r) => r.bairro))
    .map(([bairro, rs]) => ({
      bairro: formatBairroLabel(bairro),
      mediana: parseFloat(median((rs as any[]).map((r: any) => parseDecimal(r.valor_avaliacao))).toFixed(2)),
    }))
    .sort((a, b) => b.mediana - a.mediana);

  const medianaPorZona = Object.entries(groupBy(rows, (r) => r.zona))
    .map(([zona, rs]) => ({
      zona,
      mediana: parseFloat(median((rs as any[]).map((r: any) => parseDecimal(r.valor_avaliacao))).toFixed(2)),
    }))
    .sort((a, b) => b.mediana - a.mediana);

  return { cards, medianaAvaliacoes, tabelaTransacoes, medianaPorBairro, medianaPorZona };
}

function processItbiPesquisa(rows: any[]) {
  // Amostra das transações mais recentes que batem com o filtro (tabela renderiza tudo no cliente)
  const registros = [...rows]
    .sort((a, b) => new Date(b.data_transacao).getTime() - new Date(a.data_transacao).getTime())
    .slice(0, 500)
    .map((r) => ({
      data: formatDateBR(r.data_transacao),
      logradouro: r.logradouro,
      bairro: r.bairro,
      tipoImovel: r.tipo_imovel,
      valorAvaliacao: parseDecimal(r.valor_avaliacao),
    }));
  return { registros };
}

// ---------- IPTU ----------
// O IPTU.parquet bruto tem ~2 milhões de linhas (1 por imóvel por ano do exercício) — grande
// demais pra baixar e processar inteiro no navegador (trava a thread de renderização). Por isso
// o backend serve duas versões pré-agregadas via DuckDB (ver scratchpad/build_iptu_summary.js):
// - resumo: 1 linha por (ano, bairro, uso), com quantidade e soma de valor — alimenta os cards,
//   linhas de evolução e agrupamentos por bairro/uso.
// - amostra: até 30 imóveis por (ano, bairro), ordenados pelo maior valor de IPTU — alimenta a
//   tabela de pesquisa (que não é uma busca exaustiva sobre os 2M de registros, e sim uma amostra).
// Sem granularidade mensal nos dados reais: a "linha" e a "tabela" usam evolução por ano fiscal.

function getIptuFilters(filters: Filters) {
  const get = (label: string) => filters.additionalFilters?.find((f) => f.label === label)?.selected ?? [];
  return {
    year: filters.year ?? filters.years?.[filters.years.length - 1] ?? "2025",
    bairros: get("BAIRRO"),
    usos: get("USO DO IMÓVEL"),
    logradouros: get("LOGRADOURO"),
  };
}

function applyIptuResumoFilters(rows: any[], f: ReturnType<typeof getIptuFilters>, yearOverride?: string) {
  const year = yearOverride ?? f.year;
  return rows.filter((r) => {
    if (String(r.ano) !== String(year)) return false;
    if (f.bairros.length && !f.bairros.includes(r.bairro)) return false;
    if (f.usos.length && !f.usos.includes(r.uso)) return false;
    return true;
  });
}

function applyIptuAmostraFilters(rows: any[], f: ReturnType<typeof getIptuFilters>) {
  return rows.filter((r) => {
    if (String(r.ano) !== String(f.year)) return false;
    if (f.bairros.length && !f.bairros.includes(r.bairro)) return false;
    if (f.logradouros.length && !f.logradouros.includes(r.logradouro)) return false;
    return true;
  });
}

function processIptuContribuintes(rows: any[], prevYearRows: any[], allRows: any[]) {
  const totalAtual = rows.reduce((s, r) => s + r.quantidade, 0);
  const totalAnterior = prevYearRows.reduce((s, r) => s + r.quantidade, 0);
  const variacao = totalAnterior ? parseFloat((((totalAtual - totalAnterior) / totalAnterior) * 100).toFixed(2)) : 0;

  const cards = [
    { title: "Total de contribuintes", value: totalAtual },
    { title: "Total no ano anterior", value: totalAnterior },
    { title: "Variação", value: variacao },
  ];

  const byYear = groupBy(allRows, (r) => String(r.ano));
  const anos = Object.keys(byYear).sort();
  const linhaContribuintes = anos.map((ano) => ({ mes: ano, total: byYear[ano].reduce((s, r) => s + r.quantidade, 0) }));

  const tabelaVariacao = anos.slice(1).map((ano, i) => {
    const anoAnterior = anos[i];
    const total = byYear[ano].reduce((s, r) => s + r.quantidade, 0);
    const totalAnt = byYear[anoAnterior].reduce((s, r) => s + r.quantidade, 0);
    const variacaoAno = totalAnt ? parseFloat((((total - totalAnt) / totalAnt) * 100).toFixed(2)) : 0;
    return { ano, mes: "—", atual: total, anterior: totalAnt, variacao: variacaoAno };
  });

  const porBairro = Object.entries(groupBy(rows, (r) => r.bairro))
    .map(([bairro, rs]) => ({ bairro: formatBairroLabel(bairro), quantidade: rs.reduce((s, r) => s + r.quantidade, 0) }))
    .sort((a, b) => b.quantidade - a.quantidade);

  const porRPA = Object.entries(groupBy(rows, (r) => r.rpa))
    .map(([rpa, rs]) => ({ rpa, quantidade: rs.reduce((s, r) => s + r.quantidade, 0) }))
    .sort((a, b) => b.quantidade - a.quantidade);

  const porZona = Object.entries(groupBy(rows, (r) => r.zona))
    .map(([zona, rs]) => ({ zona, quantidade: rs.reduce((s, r) => s + r.quantidade, 0) }))
    .sort((a, b) => b.quantidade - a.quantidade);

  const porUso = Object.entries(groupBy(rows, (r) => r.uso)).map(([uso, rs]) => ({
    uso,
    quantidade: rs.reduce((s, r) => s + r.quantidade, 0),
  }));

  return { cards, linhaContribuintes, tabelaVariacao, porBairro, porRPA, porZona, porUso };
}

function processIptuValores(rows: any[], prevYearRows: any[], allRows: any[]) {
  const somaValor = (rs: any[]) => rs.reduce((s, r) => s + (r.valor_iptu_total || 0), 0);

  const totalAtual = somaValor(rows);
  const totalAnterior = somaValor(prevYearRows);
  const variacao = totalAnterior ? parseFloat((((totalAtual - totalAnterior) / totalAnterior) * 100).toFixed(2)) : 0;

  const cards = [
    { title: "Total do IPTU", value: parseFloat(totalAtual.toFixed(2)) },
    { title: "Total no ano anterior", value: parseFloat(totalAnterior.toFixed(2)) },
    { title: "Variação", value: variacao },
  ];

  const byYear = groupBy(allRows, (r) => String(r.ano));
  const anos = Object.keys(byYear).sort();
  const linhaValorTotal = anos.map((ano) => ({ mes: ano, valor: parseFloat(somaValor(byYear[ano]).toFixed(2)) }));

  const tabelaEvolucao = anos.slice(1).map((ano, i) => {
    const anoAnterior = anos[i];
    const valor = somaValor(byYear[ano]);
    const valorAnt = somaValor(byYear[anoAnterior]);
    const variacaoAno = valorAnt ? parseFloat((((valor - valorAnt) / valorAnt) * 100).toFixed(2)) : 0;
    return { ano, mes: "—", valorTotal: parseFloat(valor.toFixed(2)), anoAnterior: parseFloat(valorAnt.toFixed(2)), variacao: variacaoAno };
  });

  const porUso = Object.entries(groupBy(rows, (r) => r.uso)).map(([uso, rs]) => ({
    uso,
    valor: parseFloat(somaValor(rs).toFixed(2)),
  }));

  const porBairro = Object.entries(groupBy(rows, (r) => r.bairro))
    .map(([bairro, rs]) => ({ bairro: formatBairroLabel(bairro), valor: parseFloat(somaValor(rs).toFixed(2)) }))
    .sort((a, b) => b.valor - a.valor);

  const porRPA = Object.entries(groupBy(rows, (r) => r.rpa))
    .map(([rpa, rs]) => ({ rpa, valor: parseFloat(somaValor(rs).toFixed(2)) }))
    .sort((a, b) => b.valor - a.valor);

  const porZona = Object.entries(groupBy(rows, (r) => r.zona))
    .map(([zona, rs]) => ({ zona, valor: parseFloat(somaValor(rs).toFixed(2)) }))
    .sort((a, b) => b.valor - a.valor);

  return { cards, tabelaEvolucao, linhaValorTotal, porUso, porBairro, porRPA, porZona };
}

function processIptuPesquisa(rows: any[]) {
  const registros = rows.slice(0, 500).map((r) => ({
    ano: r.ano,
    logradouro: r.logradouro,
    bairro: r.bairro,
    iptu: r.valor_iptu,
    m2Construcao: r.area_construida,
    m2Terreno: r.area_terreno,
    valorEstimado: r.valor_estimado,
  }));
  return { registros };
}

export class TributosDataService {
  private static instance: TributosDataService;
  private currentYear: string = "2025";
  private dataCache: Record<string, any> = {};

  private constructor() {}

  public static getInstance(): TributosDataService {
    if (!TributosDataService.instance) {
      TributosDataService.instance = new TributosDataService();
    }
    return TributosDataService.instance;
  }

  public setYear(year: string) {
    this.currentYear = year;
  }

  private getCacheKey(tab: string, filters: Filters): string {
    return `${tab}-${this.currentYear}-${JSON.stringify(filters.additionalFilters)}`;
  }

  public async fetchDataForTab(tab: string, filters: Filters) {
    const cacheKey = this.getCacheKey(tab, filters);
    if (this.dataCache[cacheKey]) return this.dataCache[cacheKey];

    let processed: any;

    if (tab.startsWith("mercado-imobiliario")) {
      const allRows = await fetchItbiRaw();
      const f = getItbiFilters({ ...filters, year: this.currentYear });
      const rows = applyItbiFilters(allRows, f);
      // Mesmo recorte, ignorando o filtro de MÊS e o ano — série histórica completa mês a mês,
      // usada só pelas linhas (linhaTransmissoes/medianaAvaliacoes).
      const rowsPorAno = applyItbiFilters(allRows, { ...f, meses: [] }, undefined, true);

      const mesPadrao = ultimoMesCompleto(allRows.filter((r) => String(r.ano) === String(f.year)), "data_transacao");

      const additionalFiltersOptions = [
        // Só os meses com dados no ano — a aba abre no último deles (como o Power BI).
        {
          label: "MÊS",
          options: Array.from(new Set(allRows.filter((r) => String(r.ano) === String(f.year)).map((r) => getItbiMonth(r) + 1)))
            .sort((a, b) => a - b)
            .map((m) => String(m).padStart(2, "0")),
          // A base é extraída no começo do mês: pula o mês que ainda está pela metade.
          defaultOption: mesPadrao?.padStart(2, "0"),
        },
        { label: "BAIRRO", options: Array.from(new Set(allRows.map((r) => r.bairro).filter((v) => v != null))).sort() },
        { label: "TIPO DE CONSTRUÇÃO", options: Array.from(new Set(allRows.map((r) => r.tipo_construcao).filter((v) => v != null))).sort() },
        { label: "USO DO IMÓVEL", options: Array.from(new Set(allRows.map((r) => r.tipo_ocupacao).filter((v) => v != null))).sort() },
        { label: "LOGRADOURO", options: Array.from(new Set(allRows.map((r) => r.logradouro).filter((v) => v != null))).sort() },
        { label: "ZONA", options: Array.from(new Set(allRows.map((r) => r.zona).filter((v) => v))).sort() },
        { label: "TIPO DE IMÓVEL", options: Array.from(new Set(allRows.map((r) => r.tipo_imovel).filter((v) => v))).sort() },
      ];
      const yearsOptions = computeAvailableYears(allRows, (r) => r.ano);

      switch (tab) {
        case "mercado-imobiliario-avaliacoes":
          processed = { id: "tributos", itbiAvaliacoes: { ...processItbiAvaliacoes(rows, rowsPorAno), additionalFiltersOptions, yearsOptions } };
          break;
        case "mercado-imobiliario-pesquisa":
          processed = { id: "tributos", itbiPesquisa: { ...processItbiPesquisa(rows), additionalFiltersOptions, yearsOptions } };
          break;
        default: {
          // Sem mês escolhido, compara com o MESMO PERÍODO do ano anterior (até o último mês
          // que o ano atual já tem) — comparar o ano parcial com o anterior inteiro dava -45%.
          const ultimoMes = rows.length ? Math.max(...rows.map((r) => getItbiMonth(r))) : 11;
          const prevYearRows = applyItbiFilters(allRows, f, String(Number(this.currentYear) - 1)).filter(
            (r) => f.meses.length > 0 || getItbiMonth(r) <= ultimoMes
          );
          const mesesDoAno = rowsPorAno.filter((r) => String(r.ano) === String(this.currentYear)).map((r) => getItbiMonth(r));
          const ultimoMesDoAno = mesesDoAno.reduce((m, x) => Math.max(m, x), 0);
          processed = {
            id: "tributos",
            itbiContribuintes: { ...processItbiContribuintes(rows, prevYearRows, this.currentYear, rowsPorAno, ultimoMesDoAno), additionalFiltersOptions, yearsOptions },
          };
        }
      }
    } else if (tab === "iptu-pesquisa") {
      const allRows = await fetchIptuAmostra();
      const f = getIptuFilters({ ...filters, year: this.currentYear });
      const rows = applyIptuAmostraFilters(allRows, f);

      const additionalFiltersOptions = [
        { label: "BAIRRO", options: Array.from(new Set(allRows.map((r) => r.bairro).filter((v) => v != null))).sort() },
        { label: "LOGRADOURO", options: Array.from(new Set(allRows.map((r) => r.logradouro).filter((v) => v != null))).sort() },
      ];
      const yearsOptions = computeAvailableYears(allRows, (r) => r.ano);

      processed = { id: "tributos", iptuPesquisa: { ...processIptuPesquisa(rows), additionalFiltersOptions, yearsOptions } };
    } else {
      const allRows = await fetchIptuResumo();
      const f = getIptuFilters({ ...filters, year: this.currentYear });
      const rows = applyIptuResumoFilters(allRows, f);
      const prevYearRows = applyIptuResumoFilters(allRows, f, String(Number(this.currentYear) - 1));

      const additionalFiltersOptions = [
        { label: "BAIRRO", options: Array.from(new Set(allRows.map((r) => r.bairro).filter((v) => v != null))).sort() },
        { label: "USO DO IMÓVEL", options: Array.from(new Set(allRows.map((r) => r.uso).filter((v) => v != null))).sort() },
      ];
      const yearsOptions = computeAvailableYears(allRows, (r) => r.ano);

      switch (tab) {
        case "iptu-valores":
          processed = { id: "tributos", iptuValores: { ...processIptuValores(rows, prevYearRows, allRows), additionalFiltersOptions, yearsOptions } };
          break;
        default:
          processed = { id: "tributos", iptuContribuintes: { ...processIptuContribuintes(rows, prevYearRows, allRows), additionalFiltersOptions, yearsOptions } };
      }
    }

    this.dataCache[cacheKey] = processed;
    return processed;
  }
}

export const tributosDataService = TributosDataService.getInstance();
