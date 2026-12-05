import * as Plot from "@observablehq/plot";
import { useCallback, useMemo } from "react";
import { Botao } from "@/components/ui/botao";
import { Grafico, HACHURA_AUSENTE } from "@/components/ui/grafico";
import { LegendaGrafico, type TomLegenda } from "@/components/ui/legenda-grafico";
import { TabelaEquivalente } from "@/components/ui/tabela-equivalente";
import { classeDaRampa, rotulosDaRampa, type ClasseDaRampa } from "@/lib/mapa";

export interface AreaMapa {
  id: string;
  rotulo: string;
  rotuloNoMapa?: string;
  valor: number | null;
  texto: string;
  geometria: Record<string, unknown>;
  destaque?: boolean;
  semProducao?: boolean;
}

export interface GraficoMapaProps {
  titulo: string;
  subtitulo?: string;
  alt: string;
  unidade: string;
  colunaRotulo: string;
  areas: readonly AreaMapa[];
  cortes: readonly number[];
  tituloLegenda: string;
  rotuloAusente: string;
  rotuloSemProducao: string;
  aoSelecionar?: (id: string) => void;
  clicavel?: string;
  fonteTexto?: string;
  nota?: string;
  altura?: number;
}

const TONS: Record<ClasseDaRampa, NonNullable<TomLegenda>> = {
  1: "rampa1",
  2: "rampa2",
  3: "rampa3",
  4: "rampa4",
  5: "rampa5",
  6: "rampa6",
};
const CLASSES: readonly ClasseDaRampa[] = [1, 2, 3, 4, 5, 6];
const LARGURA = 560;
const FOLGA = 2;
const PASSADAS = 40;

interface CaixaRotulo {
  no: SVGTextElement;
  x: number;
  y: number;
  largura: number;
  altura: number;
  dx: number;
  dy: number;
}

function afastarRotulos(svg: SVGSVGElement | HTMLElement) {
  const nos = Array.from(svg.querySelectorAll<SVGTextElement>('g[aria-label="text"] text'));
  if (nos.length === 0 || typeof nos[0]?.getBBox !== "function") return;
  const larguraSvg = Number(svg.getAttribute("width") ?? 0);
  const alturaSvg = Number(svg.getAttribute("height") ?? 0);
  const caixas: CaixaRotulo[] = nos.map((no) => {
    const caixa = no.getBBox();
    const transformacao = no.transform.baseVal.consolidate()?.matrix;
    return {
      no,
      x: caixa.x + (transformacao?.e ?? 0),
      y: caixa.y + (transformacao?.f ?? 0),
      largura: caixa.width,
      altura: caixa.height,
      dx: 0,
      dy: 0,
    };
  });
  const dentro = (caixa: CaixaRotulo) => {
    if (larguraSvg > 0) {
      caixa.dx = Math.min(caixa.dx, larguraSvg - FOLGA - (caixa.x + caixa.largura));
      caixa.dx = Math.max(caixa.dx, FOLGA - caixa.x);
    }
    if (alturaSvg > 0) {
      caixa.dy = Math.min(caixa.dy, alturaSvg - FOLGA - (caixa.y + caixa.altura));
      caixa.dy = Math.max(caixa.dy, FOLGA - caixa.y);
    }
  };
  caixas.forEach(dentro);
  for (let passada = 0; passada < PASSADAS; passada += 1) {
    let moveu = false;
    for (let i = 0; i < caixas.length; i += 1) {
      for (let j = i + 1; j < caixas.length; j += 1) {
        const a = caixas[i] as CaixaRotulo;
        const b = caixas[j] as CaixaRotulo;
        const sobraX = Math.min(a.x + a.dx + a.largura, b.x + b.dx + b.largura) - Math.max(a.x + a.dx, b.x + b.dx);
        const topoA = a.y + a.dy;
        const topoB = b.y + b.dy;
        const sobraY = Math.min(topoA + a.altura, topoB + b.altura) - Math.max(topoA, topoB);
        if (sobraX <= 0 || sobraY <= -FOLGA) continue;
        const passo = (sobraY + FOLGA) / 2;
        const sentido = topoA <= topoB ? 1 : -1;
        a.dy -= sentido * passo;
        b.dy += sentido * passo;
        dentro(a);
        dentro(b);
        moveu = true;
      }
    }
    if (!moveu) break;
  }
  for (const caixa of caixas) {
    if (caixa.dx === 0 && caixa.dy === 0) continue;
    const atual = caixa.no.getAttribute("transform") ?? "";
    caixa.no.setAttribute("transform", `${atual} translate(${caixa.dx},${caixa.dy})`.trim());
  }
}

interface Feature {
  type: "Feature";
  properties: { id: string; rotulo: string; texto: string; destaque: boolean };
  geometry: Record<string, unknown>;
}

export function GraficoMapa({
  titulo,
  subtitulo,
  alt,
  unidade,
  colunaRotulo,
  areas,
  cortes,
  tituloLegenda,
  rotuloAusente,
  rotuloSemProducao,
  aoSelecionar,
  clicavel,
  fonteTexto,
  nota,
  altura = 460,
}: GraficoMapaProps) {
  const opcoes = useMemo<Plot.PlotOptions>(() => {
    const features: Feature[] = areas.map((area) => ({
      type: "Feature",
      properties: {
        id: area.id,
        rotulo: area.rotuloNoMapa ?? "",
        texto: `${area.rotulo}: ${area.texto}`,
        destaque: area.destaque === true,
      },
      geometry: area.geometria,
    }));
    const classeDe = (feature: Feature): ClasseDaRampa | null => {
      const valor = areas.find((area) => area.id === feature.properties.id)?.valor ?? null;
      return valor === null ? null : classeDaRampa(valor, cortes);
    };
    const classes = features.map(classeDe);
    const dasClasses = (classe: ClasseDaRampa) => features.filter((_, i) => classes[i] === classe);
    const semProducao = new Set(areas.filter((area) => area.semProducao === true).map((area) => area.id));
    const zerados = features.filter((feature) => semProducao.has(feature.properties.id));
    const ausentes = features.filter(
      (feature, i) => classes[i] === null && !semProducao.has(feature.properties.id),
    );
    const destaques = features.filter((feature) => feature.properties.destaque);
    const comRotulo = features.filter((feature) => feature.properties.rotulo !== "");
    return {
      width: LARGURA,
      height: altura,
      margin: 4,
      style: { fontFamily: "var(--font-sans)", fontSize: "11px", background: "transparent" },
      projection: { type: "mercator", domain: { type: "FeatureCollection", features } as never },
      marks: [
        ...CLASSES.map((classe) =>
          Plot.geo(dasClasses(classe), {
            fill: `var(--color-rampa-${classe})`,
            stroke: classe <= 3 ? "var(--color-contorno-area)" : "var(--color-superficie)",
            strokeWidth: classe <= 3 ? 0.8 : 1,
            strokeLinejoin: "round",
          }),
        ),
        Plot.geo(zerados, {
          fill: "var(--color-sem-producao)",
          stroke: "var(--color-contorno-area)",
          strokeWidth: 0.8,
          strokeLinejoin: "round",
        }),
        Plot.geo(ausentes, {
          fill: HACHURA_AUSENTE,
          stroke: "var(--color-contorno-area)",
          strokeWidth: 0.8,
          strokeLinejoin: "round",
        }),
        Plot.geo(destaques, {
          fill: "none",
          stroke: "var(--color-texto)",
          strokeWidth: 2.4,
          strokeLinejoin: "round",
        }),
        Plot.text(comRotulo, Plot.centroid({
          text: (feature: Feature) => feature.properties.rotulo,
          fill: "var(--color-texto)",
          stroke: "var(--color-superficie)",
          strokeWidth: 3,
          fontWeight: 600,
          fontSize: 10.5,
        })),
        Plot.geo(features, {
          fill: "var(--color-marca)",
          fillOpacity: 0,
          stroke: "none",
          className: "areas-clicaveis",
          title: (feature: Feature) => feature.properties.texto,
        }),
      ],
    };
  }, [areas, cortes, altura]);
  const aoMontar = useCallback(
    (svg: SVGSVGElement | HTMLElement) => {
      afastarRotulos(svg);
      if (aoSelecionar === undefined) return undefined;
      const caminhos = Array.from(svg.querySelectorAll<SVGPathElement>(".areas-clicaveis path"));
      const ouvintes = caminhos.map((caminho, indice) => {
        const area = areas[indice];
        const clicar = () => {
          if (area !== undefined) aoSelecionar(area.id);
        };
        const entrar = () => caminho.setAttribute("fill-opacity", "0.18");
        const sair = () => caminho.setAttribute("fill-opacity", "0");
        caminho.style.cursor = "pointer";
        caminho.style.pointerEvents = "all";
        caminho.addEventListener("click", clicar);
        caminho.addEventListener("mouseenter", entrar);
        caminho.addEventListener("mouseleave", sair);
        return () => {
          caminho.removeEventListener("click", clicar);
          caminho.removeEventListener("mouseenter", entrar);
          caminho.removeEventListener("mouseleave", sair);
        };
      });
      return () => ouvintes.forEach((limpar) => limpar());
    },
    [areas, aoSelecionar],
  );
  const rotulos = rotulosDaRampa(cortes);
  const itensLegenda = [
    ...CLASSES.map((classe) => ({
      id: `classe-${classe}`,
      tom: TONS[classe],
      rotulo: rotulos[classe - 1] ?? "",
    })),
    { id: "sem-producao", tom: "semProducao" as const, rotulo: rotuloSemProducao },
    { id: "ausente", tom: "ausente" as const, rotulo: rotuloAusente },
  ];
  return (
    <Grafico
      enfase="pergunta"
      titulo={titulo}
      subtitulo={subtitulo}
      alt={alt}
      opcoes={opcoes}
      aoMontar={aoMontar}
      clicavel={clicavel}
      fonteTexto={fonteTexto}
      nota={nota}
      legenda={<LegendaGrafico titulo={tituloLegenda} itens={itensLegenda} />}
      tabela={
        <TabelaEquivalente
          legenda={`${titulo} (${unidade})`}
          colunas={[colunaRotulo, unidade]}
          linhas={areas.map((area) => [
            aoSelecionar === undefined ? (
              area.rotulo
            ) : (
              <Botao
                key={area.id}
                variante="discreto"
                onClick={() => aoSelecionar(area.id)}
                aria-label={`Abrir ${area.rotulo}`}
              >
                {area.rotulo}
              </Botao>
            ),
            area.texto,
          ])}
        />
      }
    />
  );
}
