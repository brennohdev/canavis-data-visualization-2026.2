import * as Plot from "@observablehq/plot";
import { useCallback, useMemo, type ReactNode } from "react";
import { Botao } from "@/components/ui/botao";
import { ESTILO_GRAFICO, Grafico, HACHURA_AUSENTE } from "@/components/ui/grafico";
import { TabelaEquivalente } from "@/components/ui/tabela-equivalente";
export interface ItemRanking {
  id: string;
  rotulo: string;
  valor: number | null;
  texto: string;
  textoAcessivel?: string;
  sentido?: "acima" | "abaixo" | "igual";
  destaque?: boolean;
  ausente?: boolean;
}
export interface GraficoRankingProps {
  titulo: string;
  subtitulo?: string;
  alt: string;
  unidade: string;
  colunaRotulo: string;
  itens: readonly ItemRanking[];
  divergente?: boolean;
  cor?: "neutra" | "marca" | "sinal";
  eixo?: { esquerda?: string; direita?: string };
  referencia?: { valor: number; rotulo: string };
  formatarTick?: (valor: number) => string;
  aoSelecionar?: (id: string) => void;
  clicavel?: string;
  fonteTexto?: string;
  legenda?: ReactNode;
  nota?: string;
}
const NUMERO = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
const COR_NEUTRA = "var(--color-neutro-dado)";
function corDa(item: ItemRanking, divergente: boolean, cor: "neutra" | "marca" | "sinal"): string {
  const negativo = (item.valor ?? 0) < 0;
  if (cor === "sinal") {
    if (item.sentido === "abaixo" || (item.sentido === undefined && negativo)) {
      return "var(--color-abaixo)";
    }
    if (item.sentido === "igual") return COR_NEUTRA;
    return "var(--color-marca)";
  }
  if (item.destaque === true) return divergente && negativo ? "var(--color-abaixo)" : "var(--color-marca)";
  return cor === "marca" ? "var(--color-marca)" : COR_NEUTRA;
}
export function GraficoRanking({
  titulo,
  subtitulo,
  alt,
  unidade,
  colunaRotulo,
  itens,
  divergente = false,
  cor = "neutra",
  eixo,
  referencia,
  formatarTick = (valor) => NUMERO.format(valor),
  aoSelecionar,
  clicavel,
  fonteTexto,
  legenda,
  nota,
}: GraficoRankingProps) {
  const clicavelAtivo = aoSelecionar !== undefined;
  const opcoes = useMemo<Plot.PlotOptions>(() => {
    const valores = itens.flatMap((item) => (item.valor === null ? [] : [item.valor]));
    const minimo = Math.min(0, ...valores, referencia?.valor ?? 0);
    const maximo = Math.max(0, ...valores, referencia?.valor ?? 0);
    const amplitude = Math.max(maximo - minimo, 1);
    const folga = amplitude * 0.32;
    const dominio: [number, number] = [
      minimo < 0 ? minimo - folga : 0,
      maximo > 0 ? maximo + folga : 0,
    ];
    const larguraAusente = amplitude * 0.07;
    const altura = itens.length > 16 ? 26 : 32;
    const maiorRotulo = Math.max(...itens.map((item) => item.rotulo.length), 6);
    const presentes = itens.filter((item) => item.valor !== null && item.ausente !== true);
    const ausentes = itens.filter((item) => item.ausente === true);
    const destaques = itens.filter((item) => item.destaque === true);
    const positivos = [...presentes, ...ausentes].filter(
      (item) => item.ausente === true || (item.valor ?? 0) >= 0,
    );
    const negativos = presentes.filter((item) => (item.valor ?? 0) < 0);
    const posicaoDe = (item: ItemRanking) => (item.ausente === true ? larguraAusente : (item.valor ?? 0));
    return {
      width: 560,
      height: 70 + itens.length * altura,
      marginTop: eixo === undefined && referencia === undefined ? 14 : 36,
      marginBottom: 30,
      marginLeft: Math.min(200, Math.round(maiorRotulo * 7.6 + 14)),
      marginRight: 28,
      style: ESTILO_GRAFICO,
      x: {
        domain: dominio,
        axis: "bottom",
        label: null,
        ticks: 5,
        tickSize: 0,
        tickFormat: formatarTick,
      },
      y: {
        domain: itens.map((item) => item.id),
        label: null,
        tickSize: 0,
        tickFormat: (id: string) => itens.find((item) => item.id === id)?.rotulo ?? id,
      },
      marks: [
        Plot.gridX({ stroke: "var(--color-borda-suave)", strokeOpacity: 1, ticks: 5 }),
        Plot.barX(destaques, {
          x1: dominio[0],
          x2: dominio[1],
          y: "id",
          fill: "var(--color-marca-clara)",
          insetTop: 1,
          insetBottom: 1,
        }),
        Plot.barX(presentes, {
          x1: 0,
          x2: "valor",
          y: "id",
          fill: (item: ItemRanking) => corDa(item, divergente, cor),
          insetTop: 4,
          insetBottom: 4,
          rx: 2,
        }),
        Plot.barX(ausentes, {
          x1: 0,
          x2: larguraAusente,
          y: "id",
          fill: HACHURA_AUSENTE,
          stroke: "var(--color-eixo)",
          insetTop: 4,
          insetBottom: 4,
          rx: 2,
        }),
        Plot.text(positivos, {
          x: posicaoDe,
          y: "id",
          text: "texto",
          dx: 7,
          textAnchor: "start",
          fill: "var(--color-texto)",
          fontWeight: 600,
          stroke: "var(--color-superficie)",
          strokeWidth: 4,
        }),
        Plot.text(negativos, {
          x: "valor",
          y: "id",
          text: "texto",
          dx: -7,
          textAnchor: "end",
          fill: "var(--color-texto)",
          fontWeight: 600,
          stroke: "var(--color-superficie)",
          strokeWidth: 4,
        }),
        Plot.ruleX([0], { stroke: "var(--color-eixo)" }),
        ...(referencia === undefined
          ? []
          : [
              Plot.ruleX([referencia.valor], {
                stroke: "var(--color-neutro-dado)",
                strokeDasharray: "5 4",
                strokeWidth: 1.5,
              }),
              Plot.text([referencia.rotulo], {
                x: referencia.valor,
                frameAnchor: "top",
                dy: -24,
                fill: "var(--color-neutro-dado-texto)",
                fontWeight: 600,
              }),
            ]),
        ...(eixo?.esquerda === undefined
          ? []
          : [
              Plot.text([`← ${eixo.esquerda}`], {
                frameAnchor: "top-left",
                dy: -24,
                textAnchor: "start",
                fill: "var(--color-abaixo-texto)",
                fontWeight: 600,
              }),
            ]),
        ...(eixo?.direita === undefined
          ? []
          : [
              Plot.text([`${eixo.direita} →`], {
                frameAnchor: "top-right",
                dy: -24,
                textAnchor: "end",
                fill: "var(--color-marca)",
                fontWeight: 600,
              }),
            ]),
        ...(!clicavelAtivo
          ? []
          : [
              Plot.barX(itens, {
                x1: dominio[0],
                x2: dominio[1],
                y: "id",
                fill: "var(--color-marca)",
                fillOpacity: 0,
                className: "linhas-clicaveis",
                title: (item: ItemRanking) =>
                  `${item.rotulo}: ${item.textoAcessivel ?? item.texto}`,
              }),
            ]),
      ],
    };
  }, [itens, divergente, cor, eixo, referencia, formatarTick, clicavelAtivo]);
  const aoMontar = useCallback(
    (svg: SVGSVGElement | HTMLElement) => {
      const linhas = Array.from(svg.querySelectorAll<SVGRectElement>('.linhas-clicaveis rect'));
      const ouvintes = linhas.map((linha, indice) => {
        const item = itens[indice];
        const clicar = () => {
          if (item !== undefined) aoSelecionar?.(item.id);
        };
        const entrar = () => linha.setAttribute("fill-opacity", "0.1");
        const sair = () => linha.setAttribute("fill-opacity", "0");
        linha.style.cursor = "pointer";
        linha.addEventListener("click", clicar);
        linha.addEventListener("mouseenter", entrar);
        linha.addEventListener("mouseleave", sair);
        return () => {
          linha.removeEventListener("click", clicar);
          linha.removeEventListener("mouseenter", entrar);
          linha.removeEventListener("mouseleave", sair);
        };
      });
      return () => ouvintes.forEach((limpar) => limpar());
    },
    [itens, aoSelecionar],
  );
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
      legenda={legenda}
      nota={nota}
      tabela={
        <TabelaEquivalente
          legenda={`${titulo} (${unidade})`}
          colunas={[colunaRotulo, unidade]}
          linhas={itens.map((item) => [
            aoSelecionar === undefined ? (
              item.rotulo
            ) : (
              <Botao
                key={item.id}
                variante="discreto"
                onClick={() => aoSelecionar(item.id)}
                aria-label={`Abrir ${item.rotulo}`}
              >
                {item.rotulo}
              </Botao>
            ),
            item.textoAcessivel ?? item.texto,
          ])}
        />
      }
    />
  );
}
