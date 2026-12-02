import * as Plot from "@observablehq/plot";
import { useMemo } from "react";
import { Grafico, HACHURA_AUSENTE } from "@/components/ui/grafico";
import { TabelaEquivalente } from "@/components/ui/tabela-equivalente";
export interface PontoAno {
  ano: number;
  valor: number | null;
  situacao?: string;
}
export interface FaseGrafico {
  id: string;
  rotulo: string;
  de: number;
  ate: number;
  media: number | null;
}
export interface GraficoSerieAnualProps {
  titulo: string;
  subtitulo?: string;
  alt: string;
  unidade: string;
  rotuloSerie: string;
  pontos: readonly PontoAno[];
  formatarValor: (valor: number) => string;
  fases?: readonly FaseGrafico[];
  marco?: { ano: number; rotulo: string };
  destaque?: { ano: number; rotulo: string };
  referencia?: { rotulo: string; pontos: readonly PontoAno[] };
  fonteTexto?: string;
  nota?: string;
  baseZero?: boolean;
}
const NUMERO = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
const SEM_INFORMACAO = "sem informação";
export function GraficoSerieAnual({
  titulo,
  subtitulo,
  alt,
  unidade,
  rotuloSerie,
  pontos,
  formatarValor,
  fases = [],
  marco,
  destaque,
  referencia,
  fonteTexto,
  nota,
  baseZero = false,
}: GraficoSerieAnualProps) {
  const opcoes = useMemo<Plot.PlotOptions>(() => {
    const todos = [...pontos, ...(referencia?.pontos ?? [])].flatMap((p) =>
      p.valor === null ? [] : [p.valor],
    );
    const minimo = Math.min(...todos, Number.POSITIVE_INFINITY);
    const maximo = Math.max(...todos, 1);
    const base = !baseZero && Number.isFinite(minimo) && minimo > 0 ? Math.floor(minimo * 0.85) : 0;
    const topo = maximo * 1.12;
    const anos = pontos.map((p) => p.ano);
    const primeiro = Math.min(...anos);
    const ultimo = Math.max(...anos);
    const comValor = pontos.filter((p) => p.valor !== null);
    const ausentes = pontos.filter((p) => p.valor === null);
    const alvo = destaque === undefined ? undefined : comValor.find((p) => p.ano === destaque.ano);
    const fimDaSerie = comValor[comValor.length - 1];
    const fimDaReferencia = referencia?.pontos.filter((p) => p.valor !== null).slice(-1)[0];
    const fasesComMedia = fases.filter((fase) => fase.media !== null);
    const marcas: Plot.Markish[] = [
      Plot.gridY({ stroke: "var(--color-borda-suave)", strokeOpacity: 1, ticks: 5 }),
      Plot.rect(ausentes, {
        x1: (p: PontoAno) => p.ano - 0.5,
        x2: (p: PontoAno) => p.ano + 0.5,
        y1: base,
        y2: topo,
        fill: HACHURA_AUSENTE,
        fillOpacity: 0.55,
      }),
    ];
    if (marco !== undefined) {
      marcas.push(
        Plot.ruleX([marco.ano], {
          stroke: "var(--color-eixo)",
          strokeDasharray: "2 4",
          strokeWidth: 1.5,
        }),
        Plot.text([marco.rotulo], {
          x: marco.ano,
          frameAnchor: "top",
          textAnchor: "start",
          dx: 5,
          dy: 2,
          fill: "var(--color-neutro-dado-texto)",
        }),
      );
    }
    if (fasesComMedia.length > 0) {
      marcas.push(
        Plot.ruleY(fasesComMedia, {
          x1: (fase: FaseGrafico) => fase.de - 0.4,
          x2: (fase: FaseGrafico) => fase.ate + 0.4,
          y: "media",
          stroke: "var(--color-neutro-dado)",
          strokeWidth: 3,
          strokeOpacity: 0.55,
        }),
        Plot.text(fasesComMedia, {
          x: (fase: FaseGrafico) => (fase.de + fase.ate) / 2,
          text: (fase: FaseGrafico) => `média ${fase.rotulo}: ${formatarValor(fase.media ?? 0)}`,
          frameAnchor: "bottom",
          dy: -6,
          textAnchor: "middle",
          fill: "var(--color-neutro-dado-texto)",
          fontWeight: 600,
        }),
      );
    }
    if (referencia !== undefined) {
      marcas.push(
        Plot.lineY(referencia.pontos, {
          x: "ano",
          y: "valor",
          curve: "linear",
          stroke: "var(--color-neutro-dado)",
          strokeDasharray: "6 4",
          strokeWidth: 2,
        }),
      );
      if (fimDaReferencia !== undefined) {
        marcas.push(
          Plot.text([fimDaReferencia], {
            x: "ano",
            y: "valor",
            text: () => referencia.rotulo,
            dx: 8,
            textAnchor: "start",
            fill: "var(--color-neutro-dado-texto)",
            fontWeight: 600,
          }),
        );
      }
    }
    marcas.push(
      Plot.lineY(pontos, {
        x: "ano",
        y: "valor",
        curve: "linear",
        stroke: "var(--color-marca)",
        strokeWidth: 2.25,
        strokeLinejoin: "round",
      }),
      Plot.dot(comValor, { x: "ano", y: "valor", r: 3, fill: "var(--color-marca)" }),
    );
    if (alvo !== undefined && destaque !== undefined) {
      marcas.push(
        Plot.dot([alvo], {
          x: "ano",
          y: "valor",
          r: 7,
          fill: "var(--color-marca)",
          stroke: "var(--color-superficie)",
          strokeWidth: 2.5,
        }),
        Plot.text([alvo], {
          x: "ano",
          y: "valor",
          text: () => destaque.rotulo,
          dy: -16,
          textAnchor: "end",
          fill: "var(--color-texto)",
          fontWeight: 700,
        }),
      );
    } else if (fimDaSerie !== undefined) {
      marcas.push(
        Plot.text([fimDaSerie], {
          x: "ano",
          y: "valor",
          text: () => `${rotuloSerie}`,
          dx: 8,
          textAnchor: "start",
          fill: "var(--color-texto)",
          fontWeight: 700,
        }),
      );
    }
    marcas.push(
      Plot.tip(
        comValor,
        Plot.pointerX({
          x: "ano",
          y: "valor",
          title: (p: PontoAno) => `${p.ano}\n${formatarValor(p.valor ?? 0)}`,
        }),
      ),
    );
    const ticks: number[] = [];
    for (let ano = primeiro; ano <= ultimo; ano += 5) ticks.push(ano);
    return {
      width: 620,
      height: 320,
      marginTop: 16,
      marginBottom: 30,
      marginLeft: 48,
      marginRight: referencia === undefined && destaque !== undefined ? 24 : 84,
      style: { fontFamily: "var(--font-sans)", fontSize: "13px", background: "transparent" },
      x: {
        domain: [primeiro - 0.5, ultimo + 0.5],
        ticks,
        tickSize: 0,
        label: null,
        tickFormat: (ano: number) => String(ano),
      },
      y: {
        domain: [base, topo],
        label: null,
        ticks: 5,
        tickSize: 0,
        nice: true,
        tickFormat: (n: number) => NUMERO.format(n),
      },
      marks: marcas,
    };
  }, [pontos, fases, marco, destaque, referencia, rotuloSerie, formatarValor, baseZero]);
  const celula = (p: PontoAno | undefined) => {
    if (p === undefined || p.valor === null) return SEM_INFORMACAO;
    return p.situacao === "sem_producao" ? `${formatarValor(p.valor)} (sem produção)` : formatarValor(p.valor);
  };
  const colunas = ["Ano", rotuloSerie, ...(referencia === undefined ? [] : [referencia.rotulo])];
  const linhas = pontos.map((p) => [
    String(p.ano),
    celula(p),
    ...(referencia === undefined ? [] : [celula(referencia.pontos.find((r) => r.ano === p.ano))]),
  ]);
  return (
    <Grafico
      enfase="pergunta"
      titulo={titulo}
      subtitulo={subtitulo}
      alt={alt}
      opcoes={opcoes}
      fonteTexto={fonteTexto}
      nota={nota}
      tabela={<TabelaEquivalente legenda={`${titulo} (${unidade})`} colunas={colunas} linhas={linhas} />}
    />
  );
}
