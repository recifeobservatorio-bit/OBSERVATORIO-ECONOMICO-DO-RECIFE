import { createContext } from "react";

// Ligado pelo ChartGrabber: avisa os filhos que já existe um menu "•••" (evita menu duplicado).
export const InsideChartGrabberContext = createContext(false);
