// Rótulos de valor no estilo Power BI: o número escrito na ponta da barra ou
// em pontos-chave da linha, no lugar do eixo de valores e da grade.

const nf = (digits: number) =>
  new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: digits });

/** Valor compacto: 1,2 bi / 24,5 mi / 47,2 mil / 956 / 0,46.
 *  Espaço entre número e unidade é não-separável ( ): o Recharts quebra o
 *  rótulo em linhas na largura da barra e "147,3 mi" virava "147,3" / "mi". */
export function formatDataLabel(value: unknown): string {
  const n = Number(value);
  if (!Number.isFinite(n)) return "";
  const abs = Math.abs(n);
  if (abs >= 1e9) return `${nf(1).format(n / 1e9)} bi`;
  if (abs >= 1e6) return `${nf(1).format(n / 1e6)} mi`;
  if (abs >= 1e4) return `${nf(1).format(n / 1e3)} mil`;
  if (abs >= 100) return nf(0).format(n);
  if (abs >= 10) return nf(1).format(n);
  return nf(2).format(n);
}

/** Largura (px) do maior rótulo de valor das séries, na fonte dos rótulos. */
export function dataLabelWidth(rows: any[], keys: string[]): number {
  let longest = 0;
  rows.forEach((r) => keys.forEach((k) => (longest = Math.max(longest, formatDataLabel(r?.[k]).length))));
  return longest * 5.8 + 4;
}

/**
 * Índices das colunas cujo valor cabe escrito no topo sem encostar no de uma vizinha: rótulos
 * em alturas diferentes não se tocam. `prioridade` (ex.: Recife) entra antes dos demais.
 */
export function fittingLabels(values: unknown[], slot: number, plotHeight: number, prioridade: number[] = []): Set<number> {
  const max = Math.max(0, ...values.map((v) => Number(v) || 0)) || 1;
  const half = values.map((v) => (formatDataLabel(v).length * 5.8) / 2);
  const out: number[] = [];
  const cabe = (i: number) =>
    out.every(
      (j) =>
        Math.abs(i - j) * slot >= half[i] + half[j] + 1 ||
        (Math.abs((Number(values[i]) || 0) - (Number(values[j]) || 0)) / max) * plotHeight > 13
    );
  [...prioridade, ...values.map((_, i) => i)].forEach((i) => {
    if (!out.includes(i) && cabe(i)) out.push(i);
  });
  return new Set(out);
}

/** Folga à esquerda pro 1º rótulo inclinado do eixo não ser cortado. */
export function firstLabelMargin(label: string, slotWidth: number, fontSize = 12): number {
  return Math.round(Math.min(90, Math.max(12, label.length * fontSize * 0.5 - slotWidth / 2)));
}

/** Rótulo dentro do segmento empilhado — só quando ele é grande o bastante pro texto. */
export const renderStackedLabel = ({ x, y, width, height, value }: any) => {
  const text = formatDataLabel(value);
  if (!Number(value) || Number(height) < 12 || Number(width) < text.length * 5.8) return null;
  return (
    <text x={Number(x) + Number(width) / 2} y={Number(y) + Number(height) / 2} textAnchor="middle" dominantBaseline="central" style={{ ...DATA_LABEL_STYLE, fill: "#fff" }}>
      {text}
    </text>
  );
};

export const DATA_LABEL_STYLE = {
  fontSize: 11,
  fontWeight: 600,
  fill: "var(--bi-label-color, #1f2937)",
} as const;

/**
 * Índices dos pontos-chave de uma série (primeiro, último, máximo e mínimo) —
 * os únicos que recebem rótulo nos gráficos de linha, como no Power BI, pra
 * não amontoar números em séries longas.
 */
export function keyPointIndexes(values: unknown[], compact = false): Set<number> {
  // null/undefined = sem dado: Number(null) seria 0 e viraria o "mínimo" da série.
  const nums = values.map((v) => (v == null ? NaN : Number(v)));
  const valid = nums.map((n, i) => [n, i] as const).filter(([n]) => Number.isFinite(n));
  const out = new Set<number>();
  if (!valid.length) return out;
  out.add(valid[valid.length - 1][1]);
  let max = valid[0];
  let min = valid[0];
  for (const p of valid) {
    if (p[0] > max[0]) max = p;
    if (p[0] < min[0]) min = p;
  }
  out.add(max[1]);
  // Gráfico estreito: só máximo e último — os 4 rótulos se amontoavam.
  if (compact) return out;
  out.add(valid[0][1]);
  out.add(min[1]);
  return out;
}
