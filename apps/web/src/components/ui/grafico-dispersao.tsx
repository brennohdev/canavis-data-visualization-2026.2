import * as Plot from "@observablehq/plot";
import { useMemo } from "react";
import { Grafico } from "@/components/ui/grafico";
import { TabelaEquivalente } from "@/components/ui/tabela-equivalente";
export interface PontoDispersao {
  id: string;
  rotulo: string;
  x: number;
  y: number;
  destacar?: boolean;
}
export interface PontoDaFaixaDispersao {
  x: number;
  central: number;
  inferior: number;
  superior: number;
}
export interface GraficoDispersaoProps {
  titulo: string;
  subtitulo?: string;
  alt: string;
  rotuloX: string;
  rotuloY: string;
  colunaRotulo: string;
  pontos: readonly PontoDispersao[];
  faixa?: readonly PontoDaFaixaDispersao[];
  rotuloFaixa?: string;
  legendaDosPontos?: string;
  formatarX: (valor: number) => string;
  formatarY: (valor: number) => string;
  fonteTexto?: string;
  nota?: string;
}
const ROTULO = {
  x: "x",
  y: "y",
  text: "rotulo",
  dy: -11,
  fill: "var(--color-texto)",
  stroke: "var(--color-superficie)",
  strokeWidth: 3,
  fontWeight: 600,
} as const;
export function GraficoDispersao({
  titulo,
  subtitulo,
  alt,
  rotuloX,
  rotuloY,
  colunaRotulo,
  pontos,
  faixa = [],
  rotuloFaixa = "faixa provável da reta",
  legendaDosPontos,
  formatarX,
  formatarY,
  fonteTexto,
  nota,
}: GraficoDispersaoProps) {
  const opcoes = useMemo<Plot.PlotOptions>(() => {
    const valoresY = [
      ...pontos.map((ponto) => ponto.y),
      ...faixa.flatMap((ponto) => [ponto.inferior, ponto.superior]),
    ];
    const minimoY = Math.max(0, Math.floor(Math.min(...valoresY, 0) / 5) * 5);
    const maximoY = Math.ceil((Math.max(...valoresY, 1) * 1.08) / 5) * 5;
    const maximoX = Math.max(...pontos.map((ponto) => ponto.x), 1);
    const minimoX = Math.min(...pontos.map((ponto) => ponto.x), maximoX);
    const rotulados = pontos.filter((ponto) => ponto.destacar === true);
    const marcas: Plot.Markish[] = [
      Plot.gridY({ stroke: "var(--color-borda-suave)", strokeOpacity: 1, ticks: 5 }),
    ];
    if (faixa.length > 0) {
      marcas.push(
        Plot.areaY(faixa, {
          x: "x",
          y1: "inferior",
          y2: "superior",
          curve: "linear",
          fill: "var(--color-neutro-dado)",
          fillOpacity: 0.22,
        }),
        Plot.lineY(faixa, {
          x: "x",
          y: "central",
          curve: "linear",
          stroke: "var(--color-neutro-dado-texto)",
          strokeWidth: 2,
          strokeDasharray: "6 4",
        }),
      );
    }
    marcas.push(
      Plot.dot(pontos, {
        x: "x",
        y: "y",
        r: 4.5,
        fill: "var(--color-marca)",
        stroke: "var(--color-superficie)",
        strokeWidth: 1.5,
      }),
      Plot.text(
        rotulados.filter((ponto) => ponto.x <= maximoX * 0.85),
        { ...ROTULO, textAnchor: "middle" },
      ),
      Plot.text(
        rotulados.filter((ponto) => ponto.x > maximoX * 0.85),
        { ...ROTULO, textAnchor: "end" },
      ),
      Plot.tip(
        pontos,
        Plot.pointer({
          x: "x",
          y: "y",
          title: (ponto: PontoDispersao) =>
            `Safra ${ponto.rotulo}\n${rotuloX}: ${formatarX(ponto.x)}\n${rotuloY}: ${formatarY(ponto.y)}`,
        }),
      ),
    );
    return {
      width: 620,
      height: 340,
      marginTop: 16,
      marginBottom: 46,
      marginLeft: 52,
      marginRight: 24,
      style: { fontFamily: "var(--font-sans)", fontSize: "13px", background: "transparent" },
      x: {
        label: `${rotuloX} →`,
        labelAnchor: "center",
        domain: [minimoX * 0.92, maximoX * 1.04],
        tickFormat: (valor: number) => formatarX(valor).replace(/^R\$\s?/, "").replace(/\/t$/, ""),
        ticks: 6,
        tickSize: 0,
      },
      y: {
        domain: [minimoY, maximoY],
        label: null,
        ticks: 5,
        tickSize: 0,
        tickFormat: (valor: number) => `${valor}%`,
      },
      marks: marcas,
    };
  }, [pontos, faixa, rotuloX, rotuloY, formatarX, formatarY]);
  const colunas = [colunaRotulo, rotuloX, rotuloY];
  const linhas = pontos.map((ponto) => [ponto.rotulo, formatarX(ponto.x), formatarY(ponto.y)]);
  return (
    <Grafico
      enfase="pergunta"
      titulo={titulo}
      subtitulo={subtitulo}
      alt={alt}
      opcoes={opcoes}
      fonteTexto={fonteTexto}
      nota={nota}
      legenda={
        faixa.length > 0 || legendaDosPontos !== undefined ? (
          <p className="text-sm text-texto-secundario">
            {legendaDosPontos}
            {legendaDosPontos !== undefined && faixa.length > 0 ? " " : ""}
            {faixa.length > 0 &&
              `Linha tracejada: a reta que melhor resume os pontos. Faixa cinza: ${rotuloFaixa}.`}
          </p>
        ) : undefined
      }
      tabela={
        <TabelaEquivalente legenda={`${titulo} (${rotuloY})`} colunas={colunas} linhas={linhas} />
      }
    />
  );
}
