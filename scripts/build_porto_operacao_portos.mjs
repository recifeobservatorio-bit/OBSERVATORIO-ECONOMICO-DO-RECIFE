// Gera public/data/porto_operacao_portos.json para o gráfico "Operação dos Portos do
// País (Ton)" (Portos › Movimentação). A base de cargas que o site carrega
// (porto_cargas.parquet) só tem os portos de Pernambuco; a base completa da ANTAQ
// (PortoCargas.parquet, ~7,5 milhões de linhas) é grande demais pro navegador. Aqui ela
// é somada por porto / UF / ano / mês / ação / produto num arquivo pequeno.
//
// Os portos que estão na base de PE (porto_cargas.parquet, extração mais nova) vêm
// dela — assim Recife e Suape batem com o resto da página. Os demais vêm da base
// nacional, que pode estar um pouco defasada até chegar uma extração nova da ANTAQ.
//
// Uso (da raiz do projeto):
//   node --max-old-space-size=1200 scripts/build_porto_operacao_portos.mjs "<pasta data do backend>"
// ex.: ".../observatorio-economico-admin-backend/src/main/resources/static/arquivo fonte/data"
import fs from "fs";
import { parquetMetadataAsync, parquetReadObjects } from "hyparquet";
import { compressors } from "hyparquet-compressors";

const D = process.argv[2];
if (!D) throw new Error("Informe a pasta 'data' do backend");
const OUT = "public/data/porto_operacao_portos.json";
const COLUNAS_CARGA = ["IDAtracacao", "CDMercadoria", "VLPesoCargaBruta", "Ação", "FlagMCOperacaoCarga"];

const load = (f) => {
  const b = fs.readFileSync(`${D}/${f}`);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
};
// "Data Atracação" vem como "14/02/2023 10:35:00" — mesmo critério do site (PortoData.ts).
const mesDe = (s) => {
  const m = String(s).match(/^\d{1,2}\/(\d{1,2})\/\d{4}/);
  return m ? +m[1] : 0;
};

const atracacoes = await parquetReadObjects({
  file: load("porto_atracacao.parquet"),
  columns: ["IDAtracacao", "Porto Atracação", "SGUF", "Ano", "Data Atracação"],
  compressors,
});
const atr = new Map(atracacoes.map((a) => [String(a.IDAtracacao), a]));
const mercadorias = await parquetReadObjects({
  file: load("porto_mercadoria.parquet"),
  columns: ["CDMercadoria", "Nomenclatura Simplificada Mercadoria", "Mercadoria"],
  compressors,
});
// Mesmo nome de produto dos outros gráficos de Portos (getPortoProductNameByCode).
const nomeProduto = new Map(
  mercadorias.map((m) => [String(m.CDMercadoria), m["Nomenclatura Simplificada Mercadoria"] || m.Mercadoria])
);

const SEP = "\u0001";
const soma = new Map();
const somar = (c) => {
  if (!c.FlagMCOperacaoCarga || c.FlagMCOperacaoCarga === "0") return;
  const a = atr.get(String(c.IDAtracacao));
  if (!a || !Number(a.Ano)) return; // atracações sem data válida ficam de fora
  const peso = parseFloat(String(c.VLPesoCargaBruta).replace(",", ".")) || 0;
  const k = [
    a["Porto Atracação"],
    a.SGUF ?? "",
    Number(a.Ano),
    mesDe(a["Data Atracação"]),
    c["Ação"] ?? "",
    nomeProduto.get(String(c.CDMercadoria)) ?? "",
  ].join(SEP);
  soma.set(k, (soma.get(k) ?? 0) + peso);
};

// 1) Base de PE (a mesma que o site usa nos outros gráficos de Portos).
const cargasPE = await parquetReadObjects({ file: load("porto_cargas.parquet"), columns: COLUNAS_CARGA, compressors });
const portosPE = new Set();
for (const c of cargasPE) {
  const a = atr.get(String(c.IDAtracacao));
  if (a) portosPE.add(a["Porto Atracação"]);
  somar(c);
}

// 2) Base nacional, sem os portos que já vieram da base de PE.
const file = load("PortoCargas.parquet");
const metadata = await parquetMetadataAsync(file);
const total = Number(metadata.num_rows);
const STEP = 500000;
for (let inicio = 0; inicio < total; inicio += STEP) {
  const linhas = await parquetReadObjects({
    file,
    metadata,
    rowStart: inicio,
    rowEnd: Math.min(total, inicio + STEP),
    columns: COLUNAS_CARGA,
    compressors,
  });
  for (const c of linhas) {
    const a = atr.get(String(c.IDAtracacao));
    if (a && portosPE.has(a["Porto Atracação"])) continue;
    somar(c);
  }
  process.stderr.write(`${Math.min(total, inicio + STEP)}/${total}\n`);
}

// Formato compacto: nomes em listas e linhas com índices.
const listas = { portos: [], ufs: [], acoes: [], produtos: [] };
const indices = { portos: new Map(), ufs: new Map(), acoes: new Map(), produtos: new Map() };
const idx = (lista, v) => {
  let i = indices[lista].get(v);
  if (i === undefined) {
    i = listas[lista].length;
    listas[lista].push(v);
    indices[lista].set(v, i);
  }
  return i;
};
const linhas = [];
for (const [k, peso] of soma) {
  const [porto, uf, ano, mes, acao, produto] = k.split(SEP);
  // [porto, uf, ano, mês, ação, produto, toneladas]
  linhas.push([idx("portos", porto), idx("ufs", uf), +ano, +mes, idx("acoes", acao), idx("produtos", produto), Math.round(peso)]);
}
fs.mkdirSync("public/data", { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ ...listas, linhas }));
console.log(`${OUT}: ${linhas.length} linhas, ${(fs.statSync(OUT).size / 1e6).toFixed(2)} MB`);
