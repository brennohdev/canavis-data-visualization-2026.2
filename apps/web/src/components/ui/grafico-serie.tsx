import * as Plot from "@observablehq/plot";
import { useMemo } from "react";
import { Grafico } from "@/components/ui/grafico";
import { TabelaEquivalente } from "@/components/ui/tabela-equivalente";
import type { FonteMercado } from "@/lib/api-mercado";
import { ausente } from "@/lib/formato";
const COR = {
  marca: "var(--color-marca)",
  acucar: "var(--color-acucar)",
  etanol: "var(--color-etanol)",
  neutro: "var(--color-neutro-dado)",
} as const;
const MES_CURTO = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" });
const ANO_CURTO = new Intl.DateTimeFormat("pt-BR", { year: "2-digit", timeZone: "UTC" });
const MES = { format: (d: Date) => `${MES_CURTO.format(d).replace(".", "")}/${ANO_CURTO.format(d)}` };
const NUMERO = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const TRACO = { continuo: undefined, tracejado: "6 4" } as const;
export interface SerieGrafico {
  id: string;
  rotulo: string;
  cor: keyof typeof COR;
  traco: keyof typeof TRACO;
  pontos: readonly { data: string; valor: number }[];
}
export interface GraficoSerieProps {
  titulo: string;
  alt: string;
  unidade: string;
  series: readonly SerieGrafico[];
  formatarValor: (valor: number) => string;
  formatarData: (data: string) => string;
  fontes?: readonly FonteMercado[];
}
export function GraficoSerie({
  titulo,
  alt,
  unidade,
  series,
  formatarValor,
  formatarData,
  fontes,
}: GraficoSerieProps) {
  const opcoes = useMemo<Plot.PlotOptions>(() => {
    const unica = series.length === 1;
    const linhas = series.map((serie) =>
      Plot.lineY(
        serie.pontos.map((ponto) => ({
          data: new Date(`${ponto.data}T00:00:00Z`),
          valor: ponto.valor,
        })),
        {
          x: "data",
          y: "valor",
          curve: "linear",
          stroke: COR[serie.cor],
          strokeDasharray: TRACO[serie.traco],
          strokeWidth: 2.25,
          strokeLinejoin: "round",
          strokeLinecap: "round",
        },
      ),
    );
    const finais = series.flatMap((serie) => {
      const ultimo = serie.pontos[serie.pontos.length - 1];
      return ultimo === undefined
        ? []
        : [
            {
              rotulo: unica ? formatarValor(ultimo.valor) : serie.rotulo,
              cor: COR[serie.cor],
              data: new Date(`${ultimo.data}T00:00:00Z`),
              valor: ultimo.valor,
            },
          ];
    });
    const dicas = series.flatMap((serie) =>
      serie.pontos.map((ponto) => ({
        data: new Date(`${ponto.data}T00:00:00Z`),
        valor: ponto.valor,
        texto: `${serie.rotulo}\n${formatarData(ponto.data)}\n${formatarValor(ponto.valor)}`,
      })),
    );
    return {
      width: 560,
      height: 280,
      marginTop: 12,
      marginBottom: 28,
      marginLeft: 70,
      marginRight: unica ? 96 : 90,
      style: { fontFamily: "var(--font-sans)", fontSize: "13px", background: "transparent" },
      x: { type: "utc", label: null, ticks: 5, tickSize: 0, tickFormat: (d: Date) => MES.format(d) },
      y: { label: null, ticks: 5, tickSize: 0, nice: true, tickFormat: (n: number) => NUMERO.format(n) },
      marks: [
        Plot.gridY({ stroke: "var(--color-borda-suave)", strokeOpacity: 1, ticks: 5 }),
        ...linhas,
        Plot.dot(finais, {
          x: "data",
          y: "valor",
          r: 4.5,
          fill: "cor",
          stroke: "var(--color-superficie)",
          strokeWidth: 2,
        }),
        Plot.text(finais, {
          x: "data",
          y: "valor",
          text: "rotulo",
          dx: 10,
          textAnchor: "start",
          fill: "var(--color-texto)",
          fontWeight: 600,
        }),
        Plot.tip(dicas, Plot.pointerX({ x: "data", y: "valor", title: "texto" })),
      ],
    };
  }, [series, formatarValor, formatarData]);
  const datas = useMemo(
    () => [...new Set(series.flatMap((serie) => serie.pontos.map((ponto) => ponto.data)))].sort(),
    [series],
  );
  const linhas = useMemo(() => {
    const porSerie = series.map((serie) => new Map(serie.pontos.map((p) => [p.data, p.valor])));
    return datas.map((data) => [
      formatarData(data),
      ...porSerie.map((mapa) => {
        const valor = mapa.get(data);
        return valor === undefined ? ausente : formatarValor(valor);
      }),
    ]);
  }, [datas, series, formatarData, formatarValor]);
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
          colunas={["Data", ...series.map((serie) => serie.rotulo)]}
          linhas={linhas}
        />
      }
    />
  );
}
