"use client";

import React, { useContext } from "react";

import ChartGrabber from "./ChartGrabber";
import { InsideChartGrabberContext } from "./chartGrabberContext";

/**
 * Garante o menu "•••" (baixar imagem, tela cheia, esconder, mandar para o quadro)
 * em qualquer visual: tabelas (TableGeneric), mapas e quadros do Panorama (BiCard).
 * Se o visual já estiver dentro de um ChartGrabber, não cria um segundo menu.
 */
const WithChartMenu = ({ title, fill, children }: { title?: string; fill?: boolean; children: React.ReactNode }) => {
  const dentro = useContext(InsideChartGrabberContext);
  if (dentro) return <>{children}</>;
  return (
    <ChartGrabber title={title} fill={fill}>
      {children}
    </ChartGrabber>
  );
};

export default WithChartMenu;
