import Card from "@/components/@global/cards/Card";

// Card "Quantidade de postos pesquisados" do Power BI (abas Regional, Estadual e
// Municipal): nº de postos pesquisados no último mês do recorte filtrado.
const QuantidadePostosCard = ({ data, year, color }: any) => {
  const value = data?.totalPostos ?? "—";
  const periodo = data?.mesPostos ? `${data.mesPostos}/${year ?? ""}` : year ?? "—";
  return <Card title="Quantidade de postos pesquisados" data={value} year={periodo} color={color} local="ANP" />;
};

export default QuantidadePostosCard;
