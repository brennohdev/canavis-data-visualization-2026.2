import * as Plot from "@observablehq/plot";
import { useMemo } from "react";
import { Grafico } from "@/components/ui/grafico";
import type { FonteMercado } from "@/lib/api-mercado";
import { TabelaEquivalente } from "@/components/ui/tabela-equivalente";
export interface BarraGrafico {
  rotulo: string;
  valor: number;
  destaque: boolean;
}
export interface GraficoBarrasProps {
  titulo: string;
  alt: string;
  unidade: string;
  barras: readonly BarraGrafico[];
  formatarValor: (valor: number) => string;
  fontes?: readonly FonteMercado[];
}
export function GraficoBarras({ titulo, alt, unidade, barras, formatarValor, fontes }: GraficoBarrasProps) {
  const opcoes = useMemo<Plot.PlotOptions>(
    () => ({
      width: 440,
      height: 24 + barras.length * 40,
      marginTop: 8,
      marginBottom: 8,
      marginLeft: 96,
      marginRight: 72,
      style: { fontFamily: "var(--font-sans)", fontSize: "13px", background: "transparent" },
      x: { axis: null, domain: [0, Math.max(...barras.map((barra) => barra.valor), 1)] },
      y: { label: null, tickSize: 0, domain: barras.map((barra) => barra.rotulo) },
      marks: [
        Plot.barX(barras, {
          x: "valor",
          y: "rotulo",
          rx: 3,
          insetTop: 6,
          insetBottom: 6,
          fill: (d: BarraGrafico) => (d.destaque ? "var(--color-marca)" : "var(--color-neutro-dado)"),
        }),
        Plot.text(barras, {
          x: "valor",
          y: "rotulo",
          text: (d: BarraGrafico) => formatarValor(d.valor),
          dx: 8,
          textAnchor: "start",
          fill: "var(--color-texto)",
          fontWeight: 600,
        }),
        Plot.ruleX([0], { stroke: "var(--color-eixo)" }),
      ],
    }),
    [barras, formatarValor],
  );
  return (
    <Grafico
      titulo={titulo}
      subtitulo={unidade}
      fontes={fontes}
      alt={alt}
      opcoes={opcoes}
      tabela={
        <TabelaEquivalente
          legenda={`${titulo} (${unidade})`}
          colunas={["País", unidade]}
          linhas={barras.map((barra) => [barra.rotulo, formatarValor(barra.valor)])}
        />
      }
    />
  );
}
