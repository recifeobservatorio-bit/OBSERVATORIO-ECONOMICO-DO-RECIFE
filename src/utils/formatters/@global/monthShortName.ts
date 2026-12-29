// toLocaleString é lento e os gráficos chamam isto uma vez por linha da base: guarda cada nome.
const nomes = new Map<number, string>();

export const monthShortName = (monthNumber: number): string => {
  let nome = nomes.get(monthNumber);
  if (nome === undefined) {
    const date = new Date(2000, monthNumber - 1); // mês é zero-based
    nome = date.toLocaleString("pt-BR", { month: "short" }).replace(".", "");
    nomes.set(monthNumber, nome);
  }
  return nome;
};
