import { useState, useEffect, useId } from "react";
import {
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
  ResponsiveContainer,
  LabelList,
} from "recharts";

import { formatCategoryLabel, tooltipFormatter, yAxisFormatter } from "@/utils/formatters/@global/graphFormatter";

import { resolveCrossFilterFill, useChartCrossFilter } from "./crossFilterFill";
import CustomLegend from "../features/CustomLegend";
import CustomTooltip from "../features/CustomTooltip";

const StackerBarChartVertical = ({
  data,
  title,
  xKey,
  bars,
  colors = [],
  heightPerCategory = 50,
  visibleHeight = 300,
  tooltipEntry,
  left = -35,
  yFontSize = 12,
  maxDescriptionLength,
  tooltipTitleFontSize,
  widthY = 150,
  showPercentage = true,
  minPercentageLabelWidth = 37, // mínimo % visual da barra para exibir label <- ajeitar isso aqui
  barSize,
  maxCategories = 50,
  // percent: barras 100% empilhadas (estilo Power BI) — cada linha soma 100%
  // e o tooltip mostra a participação de cada série na categoria.
  percent = false,
}: any) => {
  const chartId = useId();
  const { crossFilterActive, visibleData, select, emphasisOpacity } = useChartCrossFilter(
    chartId,
    data,
    (entry: any) => entry[xKey],
    title,
    { emphasis: true }
  );
  const rowTotal = (entry: any) =>
    bars.reduce((sum: number, bar: any) => sum + (Number(entry[bar.dataKey]) || 0), 0);
  const [isSmallScreen, setIsSmallScreen] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsSmallScreen(window.innerWidth <= 640);
    };
    window.addEventListener("resize", handleResize);
    handleResize();
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Altura proporcional ao número de categorias — um piso fixo de 400px
  // pra poucas categorias deixava as barras esticadas/espalhadas.
  // Só as MAX_CATEGORIES maiores categorias são desenhadas: Balança ›
  // Produtos tinha ~670 linhas (SVG de 40.000px) — cada redimensionamento
  // redesenhava tudo, demorava e o ajuste de tela única entrava em loop. As
  // porcentagens continuam sobre o total de todas as categorias.
  const sortedData = [...visibleData]
    .sort((a: any, b: any) => rowTotal(b) - rowTotal(a))
    .slice(0, maxCategories);
  const chartData = percent
    ? sortedData.map((entry: any) => {
        const total = rowTotal(entry);
        const row: any = { ...entry };
        bars.forEach((bar: any) => {
          row[bar.dataKey] = total ? Math.round(((Number(entry[bar.dataKey]) || 0) / total) * 10000) / 100 : 0;
        });
        return row;
      })
    : sortedData;

  const totalHeight = Math.max(chartData.length * heightPerCategory, 150);

  const customTooltipFormatter = (value: any) => tooltipFormatter(value, percent ? "%" : tooltipEntry || "");

  // Trunca em UMA linha com reticência com base na largura real do eixo —
  // um limite fixo de caracteres (ex.: 50) ficava largo demais pra um eixo
  // de ~150px e o texto acabava invadindo a área do gráfico.
  // Margem de segurança maior que a "largura média de caractere" ingênua —
  // rótulos com muitas maiúsculas largas (M, W, A) senão estouravam a
  // largura do eixo e ficavam cortados à esquerda (texto ancorado à direita).
  const effectiveMaxLen = maxDescriptionLength ?? Math.max(6, Math.floor((widthY - 30) / (yFontSize * 0.72)));
  const truncateForYAxis = (value: string) => {
    const formatted = formatCategoryLabel(value);
    return formatted.length > effectiveMaxLen ? `${formatted.slice(0, Math.max(1, effectiveMaxLen - 1)).trimEnd()}…` : formatted;
  };

  // Renderer customizado em vez de tick+tickFormatter: o tick padrão do
  // Recharts quebra o texto em várias linhas quando ele não cabe na
  // largura do eixo, mesmo já vindo truncado — isso garante UMA linha só.
  const renderYAxisTick = ({ x, y, payload }: any) => (
    <g transform={`translate(${x},${y})`}>
      <text textAnchor="end" fontSize={yFontSize} fill="var(--yaxis-tick-color)" dy={4}>
        {truncateForYAxis(String(payload.value))}
      </text>
    </g>
  );

  // Mapeia totais por linha para cálculo de porcentagem
  const totalGlobal = visibleData.reduce((total: number, entry: any) => {
    return (
      total +
      bars.reduce((sum: number, bar: any) => sum + (Number(entry[bar.dataKey]) || 0), 0)
    );
  }, 0);

  return (
    <div className="relative bg-transparent w-full">
      {title &&       <div className="flex flex-col items-center justify-center">
        <h3 className="bi-chart-title text-center mb-[2em] font-semibold w-[90%] text-gray-800 dark:text-gray-100">{title}</h3>
      </div>}

      <div
        className="bi-bar-window overflow-y-auto overflow-x-visible"
        style={{ height: `${isSmallScreen ? 600 : visibleHeight}px` }}
      >
        {/* Conteúdo rolável: mantém a altura de todas as categorias (não é
            .bi-chart-box, que a tela única encolheria). */}
        <div style={{ height: totalHeight }}>
<ResponsiveContainer width="100%" height="100%">
          <RechartsBarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 0, right: 7, left, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              type="number" 
              tickFormatter={percent ? (v: any) => `${Math.round(Number(v))}%` : yAxisFormatter}
              domain={percent ? [0, 100] : undefined}
              ticks={percent ? [0, 25, 50, 75, 100] : undefined}
              allowDataOverflow={percent}
              tick={{ fontSize: 12, fill: "var(--yaxis-tick-color)" }} 
              orientation="top" 
            />
            <YAxis
              type="category"
              dataKey={xKey}
              tick={renderYAxisTick}
              interval={0}
              width={widthY}
            />
            <Tooltip
              content={(e) => CustomTooltip({ ...e, customTooltipFormatter, fontSize: tooltipTitleFontSize })}
            />
            <Legend
              verticalAlign="top"
              align="center"
              iconSize={20}
              content={({ payload }) => (
                <div className="flex justify-center ml-10 mt-2 w-[90%]">
                  <CustomLegend payload={payload} />
                </div>
              )}
            />
            {bars.map((bar: any, barIndex: number) => (
              <Bar
                key={barIndex}
                dataKey={bar.dataKey}
                name={bar.name}
                stackId="stack"
                fill={colors[barIndex % colors.length]}
                // Barras finas (60% da linha), como nos demais gráficos de barra.
                barSize={barSize ?? Math.max(8, Math.round(heightPerCategory * 0.6))}
                isAnimationActive={false}
              >
                {chartData.map((entry: any, dataIndex: number) => (
                  <Cell
                    key={`cell-${dataIndex}`}
                    cursor="pointer"
                    fillOpacity={emphasisOpacity(entry)}
                    onClick={() => select(chartId, String(entry[xKey]))}
                    fill={resolveCrossFilterFill({
                      crossFilterActive,
                      defaultFill: colors[barIndex % colors.length],
                      isStaticHighlighted: entry[xKey] === "Recife",
                      staticHighlightFill: colors[(barIndex % colors.length) + 1],
                    })}
                  />
                ))}

                {percent && (
                  <LabelList
                    dataKey={bar.dataKey}
                    content={({ x = 0 as any, y = 0 as any, width = 0 as any, height = 0 as any, value }: any) =>
                      Number(width) >= 34 && value ? (
                        <text x={Number(x) + Number(width) / 2} y={Number(y) + Number(height) / 2} textAnchor="middle" dominantBaseline="middle" fill="#fff" fontSize={11} fontWeight={600}>
                          {`${Number(value).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`}
                        </text>
                      ) : null
                    }
                  />
                )}
                {!percent && bar.showPercentage && showPercentage && (
                  <LabelList
                  content={({ x = 0 as number, y = 0 as any, width = 0 as any, height = 0 as any, index }) => {
                    const entry = chartData[index!];
                    const valor = Number(entry[bar.dataKey]) || 0;
                    const percentual = totalGlobal ? (valor / totalGlobal) * 100 : 0;
                
                    if (percentual.toFixed(2) === "0.00") return null;
                
                    const isInside = width >= minPercentageLabelWidth;
                    const barColor = colors[barIndex % colors.length];
                    const anchor = isInside ? "end" : "start";

                    // Fora da barra: logo depois do fim da pilha, um ao lado do outro quando
                    // mais de um segmento é estreito demais pro texto.
                    const pxPorUnidade = valor > 0 ? width / valor : 0;
                    const valores = bars.map((b: any) => Number(entry[b.dataKey]) || 0);
                    const fimDaPilha = Number(x) + valores.slice(barIndex).reduce((s: number, v: number) => s + v, 0) * pxPorUnidade;
                    const foraAntes = valores
                      .slice(0, barIndex)
                      .filter((v: number) => v * pxPorUnidade < minPercentageLabelWidth && ((v / totalGlobal) * 100).toFixed(2) !== "0.00").length;
                    const posX = isInside ? x + width - 2 : fimDaPilha + 6 + foraAntes * 46;

                    return (
                      <text
                        x={posX}
                        y={y + height / 2}
                        textAnchor={anchor}
                        dominantBaseline="middle"
                        fill={isInside ? "#fff" : barColor}
                        fontSize={12}
                        fontWeight={600}
                      >
                        {`${percentual.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`}
                      </text>
                    );
                  }}
                />
                
                
                
                
                )}
              </Bar>
            ))}

          </RechartsBarChart>
        </ResponsiveContainer>
</div>
      </div>
    </div>
  );
};

export default StackerBarChartVertical;
