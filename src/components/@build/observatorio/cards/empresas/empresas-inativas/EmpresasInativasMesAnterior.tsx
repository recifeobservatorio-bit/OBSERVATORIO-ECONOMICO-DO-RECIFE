import Card from '@/components/@global/cards/Card'
import { monthLongName } from '@/utils/formatters/@global/monthLongName'

const EmpresasInativasMesAnterior = ({
  data,
  date,
  title = `Empresas Inativas (mês) - Ano Anterior`,
  local = '',
  year,
  color,
}: any) => {
  // 'mesFiltrado' respeita o filtro de mês selecionado — 'mesPast' é o ano anterior inteiro,
  // por mês. Com um mês específico selecionado, compara com o MESMO mês do ano anterior;
  // sem filtro de mês, soma o MESMO PERÍODO do ano anterior (só os meses que o ano atual já
  // tem) — comparar o ano parcial com o ano anterior inteiro dava variações enganosas.
  const monthsData = Object.keys(data['mesFiltrado'])
  const mesEspecifico = monthsData.length === 1

  const curMonthData = monthsData.sort(
    (a: any, b: any) => +b - +a,
  )?.[0]

  const curMonthName = mesEspecifico ? monthLongName(+curMonthData) : `até ${monthLongName(+curMonthData)}`

  const mesPast = data['mesPast'] || {}
  const chartData = mesEspecifico
    ? mesPast[curMonthData] || 0
    : monthsData.reduce((acc: number, m: string) => acc + (Number(mesPast[m]) || 0), 0)

  return (
    <>
      {!!chartData && <Card
        local={local}
        title={`${title.replace('mês', curMonthName)}`}
        data={chartData}
        year={year ? String(Number(year) - 1) : year}
        color={color}
      />}
    </>

  )
}

export default EmpresasInativasMesAnterior
