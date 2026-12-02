import Card from "@/components/@global/cards/Card";

const TotalAnoAnteriorCard = ({ data, year, color }: any) => {
  const value = data?.cards?.find((c: any) => c.title === "Total no ano anterior")?.value ?? 0;
  return <Card title="Mesmo período do ano anterior" data={value} year={year ? String(Number(year) - 1) : "—"} color={color} local="ITBI" />;
};

export default TotalAnoAnteriorCard;
