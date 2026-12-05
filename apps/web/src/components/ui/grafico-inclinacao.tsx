import * as Plot from "@observablehq/plot";
import { useMemo } from "react";
import { Grafico } from "@/components/ui/grafico";
import { TabelaEquivalente } from "@/components/ui/tabela-equivalente";
export type ClasseInclinacao = "sobe" | "estavel" | "cai" | "indefinida";
export interface LinhaInclinacao {
  id: string;
  rotulo: string;
  valor: number | null;
  inferior: number | null;
  superior: number | null;
  classe: ClasseInclinacao;
  texto: string;
  oco?: boolean;
}
export interface GraficoInclinacaoProps {
  titulo: string;
  subtitulo?: string;
  alt: string;
  unidade: string;
  linhas: readonly LinhaInclinacao[];
  fonteTexto?: string;
  nota?: string;
}
const NUMERO = new Intl.NumberFormat("pt-BR", {
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});
export const PALAVRA_CLASSE: Record<ClasseInclinacao, string> = {
  sobe: "▲ sobe",
  estavel: "■ estável",
  cai: "▼ cai",
  indefinida: "sem estimativa",
};
export function GraficoInclinacao({
  titulo,
  subtitulo,
  alt,
  unidade,
  linhas,
  fonteTexto,
  nota = "Ponto cheio: janela até o último ano. Ponto vazado: a mesma janela sem o último ano. Só vale subir ou cair quando a margem de incerteza exclui zero.",
}: GraficoInclinacaoProps) {
  const opcoes = useMemo<Plot.PlotOptions>(() => {
    const validas = linhas.filter(
      (linha) => linha.valor !== null && linha.inferior !== null && linha.superior !== null,
    );
    const extremos = validas.flatMap((linha) => [linha.inferior as number, linha.superior as number]);
    const limite = Math.max(1, ...extremos.map(Math.abs)) * 1.15;
    return {
      width: 620,
      height: 60 + linhas.length * 84,
      marginTop: 12,
      marginBottom: 34,
      marginLeft: 170,
      marginRight: 24,
      style: { fontFamily: "var(--font-sans)", fontSize: "13px", background: "transparent" },
      x: {
        domain: [-limite, limite],
        label: null,
        ticks: 5,
        tickSize: 0,
        tickFormat: (n: number) => NUMERO.format(n),
      },
      y: {
        domain: linhas.map((linha) => linha.id),
        label: null,
        tickSize: 0,
        tickFormat: (id: string) => linhas.find((linha) => linha.id === id)?.rotulo ?? id,
      },
      marks: [
        Plot.gridX({ stroke: "var(--color-borda-suave)", strokeOpacity: 1, ticks: 5 }),
        Plot.ruleX([0], { stroke: "var(--color-texto)", strokeWidth: 1.5 }),
        Plot.ruleY(validas, {
          x1: "inferior",
          x2: "superior",
          y: "id",
          stroke: "var(--color-marca)",
          strokeWidth: 3,
          strokeLinecap: "round",
        }),
        Plot.dot(validas, {
          x: "valor",
          y: "id",
          r: 6,
          stroke: "var(--color-marca)",
          strokeWidth: 2.5,
          fill: (linha: LinhaInclinacao) => (linha.oco === true ? "var(--color-superficie)" : "var(--color-marca)"),
        }),
        Plot.text(linhas, {
          x: (linha: LinhaInclinacao) => linha.valor ?? 0,
          y: "id",
          text: "texto",
          dy: 26,
          textAnchor: "middle",
          fill: "var(--color-texto)",
          fontWeight: 600,
          stroke: "var(--color-superficie)",
          strokeWidth: 4,
        }),
      ],
    };
  }, [linhas]);
  return (
    <Grafico
      enfase="pergunta"
      titulo={titulo}
      subtitulo={subtitulo}
      alt={alt}
      opcoes={opcoes}
      fonteTexto={fonteTexto}
      nota={nota}
      tabela={
        <TabelaEquivalente
          legenda={`${titulo} (${unidade})`}
          colunas={["Janela", "Inclinação", "Margem de incerteza", "Leitura"]}
          linhas={linhas.map((linha) => [
            linha.rotulo,
            linha.valor === null ? "sem informação" : NUMERO.format(linha.valor),
            linha.inferior === null || linha.superior === null
              ? "sem informação"
              : `${NUMERO.format(linha.inferior)} a ${NUMERO.format(linha.superior)}`,
            PALAVRA_CLASSE[linha.classe],
          ])}
        />
      }
    />
  );
}
