import { AnacGeralHeaders, AenaCargasHeaders, AenaPassageirosHeaders } from "../@fetch/aeroporto";
import { DataWithFilters } from "../shared";

  
export interface AnacAeroportoData {
  id: "anac";
  geral: AnacGeralData;
}

export type AnacGeralData = DataWithFilters<AnacGeralHeaders> & {
  /** Todos os aeroportos (sem filtro de local), para o card "Ranking" da aba Geral. */
  dataRanking?: AnacGeralHeaders[];
};

export interface AenaAeroportoData {
  id: "aena";
  passageiros: AenaPassageirosData;
  cargas: AenaCargasData
}

export interface AenaPassageirosData extends DataWithFilters<AenaPassageirosHeaders> {
  reduce(arg0: (total: number, item: AenaPassageirosHeaders) => number, arg1: number): number;
  rawDataPassageiros: AenaPassageirosHeaders[];
  /** Todos os aeroportos (sem filtro de aeroporto), para o card de Ranking. */
  rankingData?: AenaPassageirosHeaders[];
}

export interface AenaCargasData extends DataWithFilters<AenaCargasHeaders> {
  reduce(arg0: (total: number, item: AenaCargasHeaders) => number, arg1: number): number;
  reduce(arg0: (total: number, item: AenaCargasHeaders) => number, arg1: number): number;
  rawDataCargas: AenaCargasHeaders[];
  /** Todos os aeroportos (sem filtro de aeroporto), para o card de Ranking. */
  rankingData?: AenaCargasHeaders[];
}

export type AeroportoDataResult = AnacAeroportoData | AenaAeroportoData;