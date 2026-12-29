// O micro_caged.parquet tem ~9,6 milhões de linhas e derrubava a aba do navegador. A página lê
// resumos já contados (public/data/micro_caged), gerados por scripts/build_micro_caged_resumo.mjs.
//
// Cada linha do resumo representa várias movimentações:
//   __n      quantas movimentações
//   __nSm    quantas entram no salário médio (sem intermitentes, 0,3 a 150 mínimos)
//   __somaSm soma dos salários dessas
//   __dim    a característica que a linha detalha ("base" = só mês/município/tipo/seção)
// Ver pesoLinha.ts para como as funções de soma usam esses campos.

type Resumo = { textos: string[]; linhas: number[][] };

const MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

// Códigos do layout do Novo CAGED.
const ROTULOS: Record<string, Record<string, string>> = {
  graudeinstrução: {
    "1": "Analfabeto", "2": "Até 5ª Incompleto", "3": "5ª Completo", "4": "6ª a 9ª Fundamental",
    "5": "Fundamental Completo", "6": "Médio Incompleto", "7": "Médio Completo",
    "8": "Superior Incompleto", "9": "Superior Completo", "10": "Mestrado", "11": "Doutorado",
    "80": "Pós-Graduação", "99": "Não Identificado",
  },
  raçacor: {
    "1": "Branca", "2": "Preta", "3": "Parda", "4": "Amarela", "5": "Indígena",
    "6": "Não Informada", "9": "Não Identificada",
  },
  tamestabjan: {
    "1": "Zero", "2": "1 a 4", "3": "5 a 9", "4": "10 a 19", "5": "20 a 49", "6": "50 a 99",
    "7": "100 a 249", "8": "250 a 499", "9": "500 a 999", "10": "1000 ou mais",
    "98": "Não Informado", "99": "Não Identificado",
  },
};

const cache: Record<string, Promise<any[]> | undefined> = {};

function carregar(nome: string, montar: (t: string[], l: number[]) => any): Promise<any[]> {
  const pronto = cache[nome];
  if (pronto) return pronto;
  const busca = (async () => {
    const res = await fetch(`/data/micro_caged/${nome}.json`);
    if (!res.ok) throw new Error(`Erro ao buscar resumo do CAGED: ${res.status}`);
    const { textos, linhas }: Resumo = await res.json();
    return linhas.map((l) => montar(textos, l));
  })();
  cache[nome] = busca;
  // Falhou (rede)? Não guarda o erro: a próxima visita tenta de novo.
  busca.catch(() => delete cache[nome]);
  return busca;
}

const comum = (ano: string, mes: string, municipio: string, tipo: string, secao: string) => ({
  Ano: Number(ano),
  mês: MESES[Number(mes) - 1],
  município: municipio,
  saldomovimentação: tipo,
  seção: secao,
});

export class MicroCagedData {
  constructor(private year: string) {}

  /** Todos os anos, por mês/município/tipo/seção — séries históricas e lista de anos. */
  async fetchAllYearsMicroCaged(): Promise<any[]> {
    return carregar("serie", (t, l) => ({
      ...comum(t[l[0]], t[l[1]], t[l[2]], t[l[3]], t[l[4]]),
      __dim: "base", __n: l[5], __nSm: l[6], __somaSm: l[7],
    }));
  }

  /** Só o ano, por mês/município/tipo/seção — abas comparativas. */
  async fetchSerieDoAno(): Promise<any[]> {
    return (await this.fetchAllYearsMicroCaged()).filter((r) => String(r.Ano) === String(this.year));
  }

  /** O ano com o detalhe de cada característica (sexo, idade, salário...) — abas de movimentação. */
  async fetchProcessedDataMicroCaged(): Promise<any[]> {
    const [base, dims] = await Promise.all([
      this.fetchSerieDoAno(),
      carregar(`dim_${this.year}`, (t, l) => {
        const dim = t[l[4]];
        const valor = t[l[5]];
        return {
          ...comum(this.year, t[l[0]], t[l[1]], t[l[2]], t[l[3]]),
          [dim]: ROTULOS[dim]?.[valor] ?? valor,
          __dim: dim, __n: l[6], __nSm: l[7], __somaSm: l[8],
        };
      }),
    ]);
    return base.concat(dims);
  }

  /** O ano por ocupação (CBO) — aba de salários. */
  async fetchCboMicroCaged(): Promise<any[]> {
    return carregar(`cbo_${this.year}`, (t, l) => ({
      ...comum(this.year, t[l[0]], t[l[1]], t[l[2]], t[l[3]]),
      cbo2002ocupação: t[l[4]],
      __n: l[5], __nSm: l[6], __somaSm: l[7],
    }));
  }

  clearCache(): void {
    for (const k of Object.keys(cache)) delete cache[k];
  }
}
