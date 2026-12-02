import Card from "@/components/@global/cards/Card";

// Card "Total Negociado" do Power BI (ITBI › Avaliações): soma dos valores de avaliação.
const TotalNegociadoCard = ({ data, year, color }: any) => {
  const value = data?.cards?.find((c: any) => c.title === "Total negociado")?.value ?? 0;
  return <Card title="Total Negociado (R$)" data={value} year={year ?? "—"} color={color} local="ITBI" />;
};

export default TotalNegociadoCard;
