// Resumo nacional das cargas dos portos (public/data/porto_operacao_portos.json, gerado por
// scripts/build_porto_operacao_portos.mjs). Usado pelo gráfico "Operação dos Portos do País"
// e pelo card "Principais Totalizadores" (movimentação + ranking nacional).

export type ResumoPortos = {
  portos: string[];
  ufs: string[];
  acoes: string[];
  produtos: string[];
  /** [porto, uf, ano, mês, ação, produto, toneladas] — os 4 nomes como índices */
  linhas: [number, number, number, number, number, number, number][];
};

let cache: Promise<ResumoPortos> | null = null;

export const carregarResumoPortos = () => {
  if (!cache) {
    cache = fetch("/data/porto_operacao_portos.json").then((r) => {
      if (!r.ok) throw new Error(`porto_operacao_portos.json: ${r.status}`);
      return r.json();
    });
    cache.catch(() => (cache = null));
  }
  return cache;
};

export type RecortePortos = {
  ano?: number;
  meses?: string[];
  ufs?: string[];
  acoes?: string[];
  produtos?: string[];
};

/** Toneladas por porto no recorte, do maior para o menor (portos sem carga ficam de fora). */
export const totaisPorPorto = (resumo: ResumoPortos, f: RecortePortos) => {
  const ok = (lista: string[] | undefined, valor: string) => !lista?.length || lista.includes(valor);
  const porPorto = new Map<number, number>();
  for (const [p, u, a, m, ac, pr, t] of resumo.linhas) {
    if (f.ano && a !== f.ano) continue;
    if (!ok(f.meses, String(m))) continue;
    if (!ok(f.ufs, resumo.ufs[u])) continue;
    if (!ok(f.acoes, resumo.acoes[ac])) continue;
    if (!ok(f.produtos, resumo.produtos[pr])) continue;
    porPorto.set(p, (porPorto.get(p) ?? 0) + t);
  }
  return Array.from(porPorto, ([p, carga]) => ({ porto: resumo.portos[p], carga }))
    .filter((d) => d.carga > 0)
    .sort((a, b) => b.carga - a.carga);
};

/** Lê do estado de filtros da página o recorte usado pelos dois componentes. */
export const recorteDosFiltros = (filters: any): RecortePortos & { portosMarcados: string[] } => {
  const sel = (label: string): string[] =>
    filters?.additionalFilters?.find((f: any) => f.label === label)?.selected ?? [];
  return {
    ano: Number(filters?.year ?? filters?.years?.[filters.years.length - 1]) || undefined,
    meses: sel("Mes"),
    ufs: sel("SGUF"),
    acoes: sel("Ação"),
    produtos: sel("Produto"),
    portosMarcados: sel("Porto Atracação"),
  };
};
