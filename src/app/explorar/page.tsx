import { redirect } from "next/navigation";

// O conteúdo do Explorar foi para a página Fontes; links antigos para /explorar continuam funcionando.
export default function ExplorarPage() {
  redirect("/fontes");
}
