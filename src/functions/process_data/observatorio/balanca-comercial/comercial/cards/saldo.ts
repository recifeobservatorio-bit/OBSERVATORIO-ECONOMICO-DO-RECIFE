import { BalancaHeaders } from "@/@types/observatorio/@fetch/balanca-comercial";

export const processSaldo = (
    data: BalancaHeaders[],
    year: string
  ): { saldo: number } => {
    let saldoImportExport = 0;
  
    // Saldo da balança comercial = Exportação − Importação (negativo quando importa mais, como no Power BI)
    data.forEach((item) => {
      if (item["Ano"].toString() === year) {
        const valor = item["Valor US$"] || 0;
        
        if (item["tipo"] === "Exportação") {
          saldoImportExport += valor;
        } else if (item["tipo"] === "Importação") {
          saldoImportExport -= valor;
        }
      }
    });
  
    return { saldo: saldoImportExport };
  };
  