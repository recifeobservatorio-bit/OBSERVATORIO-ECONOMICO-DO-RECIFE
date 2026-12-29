import { AdditionalFilter, Filters } from "@/@types/observatorio/shared";

// Abrir cada aba no ÚLTIMO MÊS com dados, como o Power BI (antes abria no ano inteiro).

/** Rótulos de filtro que representam o mês (ou o trimestre) em cada seção. */
export const MONTH_FILTER_LABELS = ["Mes", "MÊS", "Mês", "mes", "Trimestre", "Mes Deferimento"];

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** Posição do mês/trimestre de uma opção ("8", "08", "Agosto", "2º trimestre 2026"); -1 se não reconhecer. */
export const monthRank = (opcao: string): number => {
  const s = String(opcao).trim().toLowerCase();
  const num = s.match(/^\d+/);
  if (num) return Number(num[0]);
  const i = MESES.indexOf(s.normalize("NFD").replace(/[̀-ͯ]/g, "").slice(0, 3));
  return i >= 0 ? i + 1 : -1;
};

/**
 * Dado o que o serviço devolveu e os filtros atuais, escolhe o último mês disponível no
 * filtro de mês da aba — só se ele ainda estiver em "Tudo". Devolve null se não se aplica.
 */
export const pickLatestMonth = (
  opcoes: AdditionalFilter[],
  atuais: Filters
): { label: string; option: string } | null => {
  for (const f of opcoes) {
    if (!MONTH_FILTER_LABELS.includes(f.label) || !f.options?.length) continue;
    const atual = atuais.additionalFilters?.find((a) => a.label === f.label);
    if (atual?.selected?.length) return null; // já tem mês escolhido (pelo usuário ou pela aba)
    if (atual?.noMonthDefault) return null; // aba que, no Power BI, abre em "Tudo"
    // O serviço pode indicar o mês (ex.: pular o mês extraído pela metade).
    if (f.defaultOption && f.options.includes(f.defaultOption)) return { label: f.label, option: f.defaultOption };
    const melhor = [...f.options]
      .map((o) => ({ o, r: monthRank(o) }))
      .filter((x) => x.r > 0)
      .sort((a, b) => b.r - a.r)[0];
    return melhor ? { label: f.label, option: melhor.o } : null;
  }
  return null;
};

/**
 * Último mês COMPLETO do ano nos dados (a base é extraída no meio do mês: o último mês
 * costuma vir pela metade e a aba abria com variações absurdas, ex.: -86%). Se a data mais
 * recente não chega perto do fim do mês, usa o mês anterior.
 */
export const ultimoMesCompleto = (rows: any[], campoData: string): string | undefined => {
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
