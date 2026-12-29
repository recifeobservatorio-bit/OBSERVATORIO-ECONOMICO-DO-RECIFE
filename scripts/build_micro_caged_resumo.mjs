// Gera os resumos do CAGED Microdados lidos pelo site (public/data/micro_caged/*.json).
//
// O micro_caged.parquet tem ~9,6 milhões de linhas (1 por admissão/demissão): abrir isso no
// navegador derruba a aba por falta de memória. Aqui as linhas viram contagens:
//   serie.json      – todos os anos, por mês/município/tipo/seção (comparativos e filtros)
//   dim_<ano>.json  – por mês/município/tipo/agrupamento x cada característica dos gráficos
//   cbo_<ano>.json  – por mês/município/tipo/agrupamento x ocupação (tabela de salários)
//
// Uso (da raiz do projeto), sempre que o backend receber um micro_caged.parquet novo:
//   node scripts/build_micro_caged_resumo.mjs "<backend>/src/main/resources/static/arquivo fonte/data"
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { fileURLToPath } from "node:url";

import { asyncBufferFromFile, parquetMetadataAsync, parquetRead } from "hyparquet";
import { compressors } from "hyparquet-compressors";

const PARTES = 3;
const COLUNAS = [
  "município", "mês", "saldomovimentação", "salário", "tamestabjan", "graudeinstrução", "sexo",
  "seção", "raçacor", "horascontratuais", "idade", "cbo2002ocupação", "indtrabintermitente", "Ano",
];
// Mesmo recorte de getSmFiltred.ts: sem intermitentes, salário entre 0,3 e 150 mínimos.
const SM = 1518;
// Agrupamento econômico -> seção que o representa nas linhas (ver gropoHash.ts).
const REPRESENTANTE = { A: "A", B: "B", C: "B", D: "B", E: "B", F: "F", G: "G" };
// Faixas dos gráficos (mesmas de MovimentacaoSalario/Etaria/Horas): guarda um valor de cada faixa.
const faixa = (v, limites) => {
  const c = Math.ceil(Number(v));
  const f = limites.find(([a, b]) => c >= a && c <= b);
  return f ? f[1] : null;
};
const SALARIO = [[0, 1500], [1501, 3000], [3001, 4500], [4501, 6000], [6001, 7500], [7501, 9000], [9001, 1e14]];
const IDADE = [[10, 14], [15, 17], [18, 24], [25, 29], [30, 39], [40, 49], [50, 64], [65, 120]];
const HORAS = [[0, 20], [20, 30], [30, 40], [40, 44], [44, 120]];

async function processarParte({ arquivo, parte }) {
  const file = await asyncBufferFromFile(arquivo);
  const metadata = await parquetMetadataAsync(file);
  const mapas = { serie: new Map(), dim: new Map(), cbo: new Map() };
  const somar = (mapa, chave, sm, salario) => {
    let v = mapa.get(chave);
    if (!v) mapa.set(chave, (v = [0, 0, 0]));
    v[0] += 1;
    if (sm) {
      v[1] += 1;
      v[2] += salario;
    }
  };

  let inicio = 0;
  for (let g = 0; g < metadata.row_groups.length; g++) {
    const fim = inicio + Number(metadata.row_groups[g].num_rows);
    if (g % PARTES === parte) {
      await parquetRead({
        file, metadata, compressors, columns: COLUNAS, rowStart: inicio, rowEnd: fim,
        onComplete: (linhas) => {
          for (const [mun, mes, tipo, salario, tam, instr, sexo, secao, raca, horas, idade, cbo, interm, ano] of linhas) {
            const sal = Number(salario) || 0;
            const sm = Number(interm) === 0 && sal > SM * 0.3 && sal < SM * 150;
            const base = `${ano}|${mes}|${mun}|${tipo}|`;
            somar(mapas.serie, `${base}${secao}`, sm, sal);
            const grupo = `${base}${REPRESENTANTE[secao] ?? "H"}|`;
            const dims = [
              ["salário", faixa(sal, SALARIO)], ["tamestabjan", tam], ["graudeinstrução", instr], ["sexo", sexo],
              ["raçacor", raca], ["horascontratuais", horas == null ? null : faixa(horas, HORAS)],
              ["idade", idade == null ? null : faixa(idade, IDADE)],
            ];
            for (const [nome, valor] of dims) if (valor != null) somar(mapas.dim, `${grupo}${nome}|${valor}`, sm, sal);
            if (sm && cbo != null) somar(mapas.cbo, `${grupo}${cbo}`, sm, sal);
          }
        },
      });
    }
    inicio = fim;
  }
  return mapas;
}

if (!isMainThread) {
  parentPort.postMessage(await processarParte(workerData));
} else {
  const pasta = process.argv[2];
  if (!pasta) {
    console.error('Uso: node scripts/build_micro_caged_resumo.mjs "<pasta com micro_caged.parquet>"');
    process.exit(1);
  }
  const arquivo = join(pasta, "micro_caged.parquet");
  const partes = await Promise.all(
    Array.from({ length: PARTES }, (_, parte) => new Promise((ok, erro) => {
      const w = new Worker(fileURLToPath(import.meta.url), { workerData: { arquivo, parte } });
      w.once("message", ok);
      w.once("error", erro);
    }))
  );
  const juntar = (nome) => {
    const total = new Map();
    for (const p of partes) for (const [k, v] of p[nome]) {
      const t = total.get(k);
      if (t) v.forEach((x, i) => (t[i] += x));
      else total.set(k, [...v]);
    }
    return total;
  };

  // Formato: "textos" guarda cada valor uma vez; "linhas" traz índices em textos + contagens.
  const destino = join("public", "data", "micro_caged");
  mkdirSync(destino, { recursive: true });
  const gravar = (nome, mapa, ano) => {
    const textos = [];
    const indice = new Map();
    const id = (t) => {
      if (!indice.has(t)) indice.set(t, textos.push(t) - 1);
      return indice.get(t);
    };
    const linhas = [];
    for (const [k, [n, nSm, soma]] of mapa) {
      const [a, ...resto] = k.split("|");
      if (ano && a !== ano) continue;
      linhas.push([...(ano ? resto : [a, ...resto]).map(id), n, nSm, Math.round(soma)]);
    }
    const json = JSON.stringify({ textos, linhas });
    writeFileSync(join(destino, `${nome}.json`), json);
    console.log(nome, linhas.length, "linhas", (json.length / 1e6).toFixed(2), "MB");
  };
  const serie = juntar("serie");
  const dim = juntar("dim");
  const cbo = juntar("cbo");
  gravar("serie", serie);
  const anos = [...new Set([...serie.keys()].map((k) => k.split("|")[0]))].sort();
  for (const ano of anos) {
    gravar(`dim_${ano}`, dim, ano);
    gravar(`cbo_${ano}`, cbo, ano);
  }
  console.log("total de movimentações:", [...serie.values()].reduce((s, v) => s + v[0], 0));
}
