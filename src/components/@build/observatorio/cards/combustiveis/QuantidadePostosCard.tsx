import Card from "@/components/@global/cards/Card";

// Card "Quantidade de postos pesquisados" do Power BI (abas Regional, Estadual e
// Municipal): soma do nº de postos pesquisados no recorte filtrado.
const QuantidadePostosCard = ({ data, year, color }: any) => {
  const value = data?.totalPostos ?? "—";
  return <Card title="Quantidade de postos pesquisados" data={value} year={year ?? "—"} color={color} local="ANP" />;
};

export default QuantidadePostosCard;
