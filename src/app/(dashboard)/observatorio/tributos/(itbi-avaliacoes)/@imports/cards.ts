import React from "react";

const cards = [
  { Component: React.lazy(() => import("@/components/@build/observatorio/cards/tributos/itbiAvaliacoes/MaiorAvaliacaoCard")) },
  { Component: React.lazy(() => import("@/components/@build/observatorio/cards/tributos/itbiAvaliacoes/ValorMedioAvaliacaoCard")) },
  { Component: React.lazy(() => import("@/components/@build/observatorio/cards/tributos/itbiAvaliacoes/TotalTransmissoesCard")) },
  { Component: React.lazy(() => import("@/components/@build/observatorio/cards/tributos/itbiAvaliacoes/TotalNegociadoCard")) },
];

export default cards;
