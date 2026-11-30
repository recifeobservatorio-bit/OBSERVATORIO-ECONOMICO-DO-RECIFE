import { fetchCapagRaw } from "@/@api/http/to-charts/capag/CapagData";
import { CapagHistoricoAno, CapagIndicador, CapagMunicipioData } from "@/@types/observatorio/@data/capagData";
import { Filters } from "@/@types/observatorio/shared";
import { computeAvailableYears } from "@/utils/filters/@features/computeAvailableYears";

type CapagRawRow = {
  municipio: string;
  cod_ibge: number;
  uf: string;
  capag_oficial: string;
  ano: number;
  nota: string;
  indicador: string;
  valor: number;
};

type CampoHistorico = "endividamento" | "liquidez" | "poupancaCorrente";

const CAMPO_POR_INDICADOR: Record<string, CampoHistorico> = {
  "Endividamento": "endividamento",
  "Liquidez": "liquidez",
  "Poupança Corrente": "poupancaCorrente",
};

// O "Município" do CSV vem como "Jaboatão dos Guararapes - PE"; a UF já é uma coluna à parte.
function limparNomeMunicipio(municipioComUf: string): string {
  return municipioComUf.replace(/\s*-\s*[A-Z]{2}$/, "").trim();
}

// Normaliza acentos/caixa pra casar o nome vindo do mapa (API do IBGE) com o nome do CSV.
function normalizarChave(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

// Nomes de município não são únicos no Brasil (várias "Nova Olinda", "Bom Jesus" etc.),
// então o filtro guarda município+UF combinados num só valor ("Olinda - PE") em vez de
// dois campos separados — dois campos independentes deixavam fácil selecionar só um dos dois.
function separarMunicipioUf(valor: string): { municipio: string; uf: string } | null {
  const match = valor.match(/^(.*?)\s*-\s*([A-Z]{2})$/);
  if (!match) return null;
  return { municipio: match[1].trim(), uf: match[2] };
}

function montarMunicipioData(
  rows: CapagRawRow[],
  municipioAlvo: string,
  ufAlvo: string,
  anoPreferido?: string
): CapagMunicipioData | null {
  const alvo = normalizarChave(municipioAlvo);
  const linhasMunicipio = rows.filter(
    (r) => r.uf === ufAlvo && normalizarChave(limparNomeMunicipio(r.municipio)) === alvo
  );
  if (linhasMunicipio.length === 0) return null;

  const porAno = new Map<number, CapagRawRow[]>();
  for (const row of linhasMunicipio) {
    if (!porAno.has(row.ano)) porAno.set(row.ano, []);
    porAno.get(row.ano)!.push(row);
  }

  const anosDisponiveis = [...porAno.keys()].sort((a, b) => a - b);
  if (anosDisponiveis.length === 0) return null;

  const anoNumeroPreferido = anoPreferido ? parseInt(anoPreferido, 10) : NaN;
  const anoAtual = anosDisponiveis.includes(anoNumeroPreferido)
    ? anoNumeroPreferido
    : anosDisponiveis[anosDisponiveis.length - 1];

  // 'valor' vem null na fonte pra boa parte de 2023-2025 (o Tesouro Nacional publica a nota/
  // classificação antes do indicador numérico detalhado) — mantemos null em vez de forçar 0,
  // senão vira um "zero" falso nas tabelas/gráficos em vez de "sem dado".
  const historico: CapagHistoricoAno[] = anosDisponiveis.map((ano) => {
    const entry: CapagHistoricoAno = { ano: String(ano), endividamento: null, liquidez: null, poupancaCorrente: null };
    for (const row of porAno.get(ano)!) {
      const campo = CAMPO_POR_INDICADOR[row.indicador];
      if (campo) entry[campo] = Number.isFinite(row.valor) ? row.valor : null;
    }
    return entry;
  });

  const linhasAnoAtual = porAno.get(anoAtual)!;
  const indicadorAtual = (nomeIndicador: string): CapagIndicador => {
    const row = linhasAnoAtual.find((r) => r.indicador === nomeIndicador);
    return {
      valor: row && Number.isFinite(row.valor) ? row.valor : null,
      nota: row?.nota ?? "n.d.",
    };
  };

  return {
    municipio: limparNomeMunicipio(linhasAnoAtual[0].municipio),
    uf: ufAlvo,
    notaGeral: linhasAnoAtual[0]?.capag_oficial ?? "n.d.",
    endividamento: indicadorAtual("Endividamento"),
    liquidez: indicadorAtual("Liquidez"),
    poupancaCorrente: indicadorAtual("Poupança Corrente"),
    historico,
  };
}

function construirOpcoes(rows: CapagRawRow[]) {
  const municipios = [...new Set(rows.map((r) => `${limparNomeMunicipio(r.municipio)} - ${r.uf}`))].sort((a, b) =>
    a.localeCompare(b, "pt-BR")
  );
  const ufs = [...new Set(rows.map((r) => r.uf).filter(Boolean))].sort();
  return { municipios, ufs };
}

export class CapagDataService {
  private static instance: CapagDataService;
  private currentYear: string = "2024";
  private dataCache: Record<string, any> = {};
  private opcoesCache: { municipios: string[]; ufs: string[] } | null = null;

  private constructor() {}

  public static getInstance(): CapagDataService {
    if (!CapagDataService.instance) {
      CapagDataService.instance = new CapagDataService();
    }
    return CapagDataService.instance;
  }

  public setYear(year: string) {
    this.currentYear = year;
  }

  public async fetchDataForTab(tab: string, filters: Filters) {
    const municipioSelecionado = filters.additionalFilters?.find((f) => f.label === "MUNICÍPIO")?.selected?.[0];
    const ano = filters.year ?? this.currentYear;

    const ufsSelecionadas = filters.additionalFilters?.find((f) => f.label === "UF")?.selected ?? [];

    const cacheKey = `${ano}-${municipioSelecionado ?? ""}-${ufsSelecionadas.join(",")}`;
    if (this.dataCache[cacheKey]) return this.dataCache[cacheKey];

    const rawRows = (await fetchCapagRaw()) as CapagRawRow[] | null;

    if (rawRows && !this.opcoesCache) {
      this.opcoesCache = construirOpcoes(rawRows);
    }

    const municipioParaComparar = municipioSelecionado ? separarMunicipioUf(municipioSelecionado) : null;

    const recife = rawRows ? montarMunicipioData(rawRows, "Recife", "PE", ano) : null;
    const comparado =
      rawRows && municipioParaComparar
        ? montarMunicipioData(rawRows, municipioParaComparar.municipio, municipioParaComparar.uf, ano)
        : null;

    const processed = {
      id: "capag",
      geral: {
        recife,
        comparado,
        additionalFiltersOptions: [
          { label: "UF", options: this.opcoesCache?.ufs ?? [], selected: [] },
          {
            label: "MUNICÍPIO",
            // Como no Power BI: com UF marcada, a lista mostra só os municípios dela.
            options: (this.opcoesCache?.municipios ?? []).filter(
              (m) => !ufsSelecionadas.length || ufsSelecionadas.includes(m.split(" - ").pop() ?? "")
            ),
            selected: [],
            allowMultiple: false,
          },
        ],
        yearsOptions: rawRows ? computeAvailableYears(rawRows, (r) => r.ano) : [],
      },
    };

    this.dataCache[cacheKey] = processed;
    return processed;
  }
}

export const capagDataService = CapagDataService.getInstance();
