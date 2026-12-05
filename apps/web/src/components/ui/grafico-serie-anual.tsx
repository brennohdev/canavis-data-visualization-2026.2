import * as Plot from "@observablehq/plot";
import { useMemo } from "react";
import { Grafico, HACHURA_AUSENTE } from "@/components/ui/grafico";
import { LegendaGrafico } from "@/components/ui/legenda-grafico";
import type { FaixaOscilacao } from "@/lib/faixa";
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
export interface MetaGrafico {
  id: string;
  rotulo: string;
  valor: number;
  ativa?: boolean;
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
  metas?: readonly MetaGrafico[];
  fonteTexto?: string;
  nota?: string;
  baseZero?: boolean;
  faixa?: FaixaOscilacao;
}
const NUMERO = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
const SEM_INFORMACAO = "sem informação";
const ROTULO_ALTURA = 16;
const ALTURA_GRAFICO = 380;
function espalharRotulos(posicoes: readonly number[], minimo: number): number[] {
  const ordem = posicoes.map((posicao, indice) => ({ posicao, indice })).sort((a, b) => a.posicao - b.posicao);
  const ajustadas = new Array<number>(posicoes.length).fill(0);
  let anterior = Number.NEGATIVE_INFINITY;
  for (const { posicao, indice } of ordem) {
    const alvo = Math.max(posicao, anterior + minimo);
    ajustadas[indice] = alvo;
    anterior = alvo;
  }
  return ajustadas;
}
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
  metas = [],
  fonteTexto,
  nota,
  baseZero = false,
  faixa,
}: GraficoSerieAnualProps) {
  const opcoes = useMemo<Plot.PlotOptions>(() => {
    const todos = [
      ...[...pontos, ...(referencia?.pontos ?? [])].flatMap((p) => (p.valor === null ? [] : [p.valor])),
      ...(faixa === undefined
        ? []
        : faixa.nivel.flatMap((p) =>
            p.valor === null ? [] : [p.valor - faixa.amplitude, p.valor + faixa.amplitude],
          )),
      ...metas.map((meta) => meta.valor),
    ];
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
    const faixaDesenhada =
      faixa === undefined
        ? []
        : faixa.nivel.flatMap((p) =>
            p.valor === null
              ? []
              : [{ ano: p.ano, de: p.valor - faixa.amplitude, ate: p.valor + faixa.amplitude }],
          );
    const marcas: Plot.Markish[] = [
      Plot.gridY({ stroke: "var(--color-borda-suave)", strokeOpacity: 1, ticks: 5 }),
      Plot.areaY(faixaDesenhada, {
        x: "ano",
        y1: "de",
        y2: "ate",
        curve: "linear",
        fill: "var(--color-marca)",
        fillOpacity: 0.2,
      }),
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
    if (metas.length > 0) {
      const altura = ALTURA_GRAFICO - 16 - 30;
      const escala = (topo - base) / altura;
      const posicoes = espalharRotulos(
        metas.map((meta) => (topo - meta.valor) / escala),
        ROTULO_ALTURA,
      );
      const rotulos = metas.map((meta, indice) => ({
        ...meta,
        posicao: topo - (posicoes[indice] ?? 0) * escala,
      }));
      const trecho = { x1: primeiro - 0.5, x2: ultimo + 0.5, y: "valor" } as const;
      marcas.push(
        Plot.ruleY(
          metas.filter((meta) => meta.ativa !== true),
          {
            ...trecho,
            stroke: "var(--color-neutro-dado)",
            strokeWidth: 1.75,
            strokeDasharray: "6 4",
          },
        ),
        Plot.ruleY(
          metas.filter((meta) => meta.ativa === true),
          { ...trecho, stroke: "var(--color-texto)", strokeWidth: 2.25 },
        ),
        Plot.text(rotulos, {
          x: ultimo + 0.5,
          y: "posicao",
          dx: 6,
          text: (meta: MetaGrafico) => `${meta.rotulo} ${formatarValor(meta.valor)}`,
          textAnchor: "start",
          fill: (meta: MetaGrafico) =>
            meta.ativa === true ? "var(--color-texto)" : "var(--color-neutro-dado-texto)",
          fontWeight: 600,
        }),
      );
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
      height: ALTURA_GRAFICO,
      marginTop: 16,
      marginBottom: 30,
      marginLeft: 48,
      marginRight: metas.length > 0 ? 240 : referencia === undefined && destaque !== undefined ? 24 : 84,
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
  }, [pontos, fases, marco, destaque, referencia, metas, rotuloSerie, formatarValor, baseZero, faixa]);
  const celula = (p: PontoAno | undefined) => {
    if (p === undefined || p.valor === null) return SEM_INFORMACAO;
    return p.situacao === "sem_producao" ? `${formatarValor(p.valor)} (sem produção)` : formatarValor(p.valor);
  };
  const colunas = [
    "Ano",
    rotuloSerie,
    ...(referencia === undefined ? [] : [referencia.rotulo]),
    ...(faixa === undefined ? [] : ["Nível suavizado (média de 3 anos)", "Faixa de oscilação típica"]),
  ];
  const celulasDaFaixa = (ano: number): string[] => {
    if (faixa === undefined) return [];
    const nivel = faixa.nivel.find((p) => p.ano === ano)?.valor ?? null;
    if (nivel === null) return [SEM_INFORMACAO, SEM_INFORMACAO];
    return [
      formatarValor(nivel),
      `${formatarValor(nivel - faixa.amplitude)} a ${formatarValor(nivel + faixa.amplitude)}`,
    ];
  };
  const linhas = [
    ...pontos.map((p) => [
      String(p.ano),
      celula(p),
      ...(referencia === undefined ? [] : [celula(referencia.pontos.find((r) => r.ano === p.ano))]),
      ...celulasDaFaixa(p.ano),
    ]),
    ...metas.map((meta) => [
      `Meta: ${meta.rotulo}`,
      formatarValor(meta.valor),
      ...(referencia === undefined ? [] : [SEM_INFORMACAO]),
      ...(faixa === undefined ? [] : [SEM_INFORMACAO, SEM_INFORMACAO]),
    ]),
  ];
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
        faixa === undefined ? undefined : (
          <LegendaGrafico
            titulo="Como ler a linha e a faixa"
            itens={[
              { id: "ano", tom: "serieAnual", rotulo: "Produtividade de cada ano" },
              {
                id: "faixa",
                tom: "faixa",
                rotulo: `Faixa de oscilação típica (nível suavizado, média de 3 anos, mais ou menos ${formatarValor(faixa.amplitude)})`,
              },
            ]}
          />
        )
      }
      tabela={<TabelaEquivalente legenda={`${titulo} (${unidade})`} colunas={colunas} linhas={linhas} />}
    />
  );
}
