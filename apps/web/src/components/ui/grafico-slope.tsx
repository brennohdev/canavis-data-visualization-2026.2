import * as Plot from "@observablehq/plot";
import { useCallback, useMemo } from "react";
import { Botao } from "@/components/ui/botao";
import { Grafico } from "@/components/ui/grafico";
import { LegendaGrafico } from "@/components/ui/legenda-grafico";
import { TabelaEquivalente } from "@/components/ui/tabela-equivalente";
import { espalharRotulos, type LinhaDePosicao, type Movimento } from "@/lib/slope";

export interface GraficoSlopeProps {
  titulo: string;
  subtitulo?: string;
  alt: string;
  anoInicial: number;
  anoFinal: number;
  rotuloInicial?: string;
  linhas: readonly LinhaDePosicao[];
  destaque: string;
  formatarValor: (valor: number) => string;
  aoSelecionar?: (id: string) => void;
  clicavel?: string;
  fonteTexto?: string;
  nota?: string;
}

const COR: Record<Movimento, string> = {
  ganhou: "var(--color-marca)",
  perdeu: "var(--color-abaixo)",
  manteve: "var(--color-neutro-dado)",
};
const PALAVRA: Record<Movimento, string> = {
  ganhou: "ganhou posição",
  perdeu: "perdeu posição",
  manteve: "manteve a posição",
};
const ALTURA_LINHA = 26;
const MARGEM_TOPO = 40;
const MARGEM_BASE = 16;

interface Ponta {
  id: string;
  lado: 0 | 1;
  y: number;
  texto: string;
  destaque: boolean;
  movimento: Movimento;
}

export function GraficoSlope({
  titulo,
  subtitulo,
  alt,
  anoInicial,
  anoFinal,
  rotuloInicial,
  linhas,
  destaque,
  formatarValor,
  aoSelecionar,
  clicavel,
  fonteTexto,
  nota,
}: GraficoSlopeProps) {
  const desenhadas = useMemo(
    () => linhas.filter((linha) => linha.inicio !== null && linha.fim !== null && linha.movimento !== null),
    [linhas],
  );
  const opcoes = useMemo<Plot.PlotOptions>(() => {
    const altura = MARGEM_TOPO + MARGEM_BASE + Math.max(desenhadas.length, 4) * ALTURA_LINHA;
    const util = altura - MARGEM_TOPO - MARGEM_BASE;
    const valores = desenhadas.flatMap((linha) => [linha.inicio ?? 0, linha.fim ?? 0]);
    const minimo = Math.min(...valores);
    const maximo = Math.max(...valores);
    const lacuna = ((maximo - minimo) / util) * 18;
    const esquerda = espalharRotulos(desenhadas.map((linha) => linha.inicio ?? 0), lacuna);
    const direita = espalharRotulos(desenhadas.map((linha) => linha.fim ?? 0), lacuna);
    const pontas: Ponta[] = desenhadas.flatMap((linha, i) => [
      {
        id: linha.id,
        lado: 0 as const,
        y: esquerda[i] ?? 0,
        texto: `${formatarValor(linha.inicio ?? 0)}  ${linha.posicaoInicio}º ${linha.rotulo}`,
        destaque: linha.id === destaque,
        movimento: linha.movimento ?? "manteve",
      },
      {
        id: linha.id,
        lado: 1 as const,
        y: direita[i] ?? 0,
        texto: `${linha.posicaoFim}º ${linha.rotulo}  ${formatarValor(linha.fim ?? 0)}`,
        destaque: linha.id === destaque,
        movimento: linha.movimento ?? "manteve",
      },
    ]);
    const todos = [...valores, ...pontas.map((ponta) => ponta.y)];
    const ordenadas = [...desenhadas].sort(
      (a, b) => Number(a.id === destaque) - Number(b.id === destaque),
    );
    return {
      height: altura,
      marginTop: MARGEM_TOPO,
      marginBottom: MARGEM_BASE,
      marginLeft: 118,
      marginRight: 118,
      style: { fontFamily: "var(--font-sans)", fontSize: "12px", background: "transparent" },
      x: { domain: [0, 1], axis: null },
      y: { domain: [Math.min(...todos), Math.max(...todos)], axis: null },
      marks: [
        Plot.link(ordenadas, {
          x1: 0,
          x2: 1,
          y1: (linha: LinhaDePosicao) => linha.inicio ?? 0,
          y2: (linha: LinhaDePosicao) => linha.fim ?? 0,
          stroke: (linha: LinhaDePosicao) => COR[linha.movimento ?? "manteve"],
          strokeWidth: (linha: LinhaDePosicao) => (linha.id === destaque ? 4 : 1.75),
          strokeOpacity: (linha: LinhaDePosicao) => (linha.id === destaque ? 1 : 0.8),
          strokeLinecap: "round",
        }),
        Plot.dot(ordenadas, {
          x: 0,
          y: (linha: LinhaDePosicao) => linha.inicio ?? 0,
          fill: (linha: LinhaDePosicao) => COR[linha.movimento ?? "manteve"],
          r: (linha: LinhaDePosicao) => (linha.id === destaque ? 5 : 3),
        }),
        Plot.dot(ordenadas, {
          x: 1,
          y: (linha: LinhaDePosicao) => linha.fim ?? 0,
          fill: (linha: LinhaDePosicao) => COR[linha.movimento ?? "manteve"],
          r: (linha: LinhaDePosicao) => (linha.id === destaque ? 5 : 3),
        }),
        ...([false, true] as const).flatMap((forte) =>
          ([0, 1] as const).map((lado) =>
            Plot.text(
              pontas.filter((ponta) => ponta.lado === lado && ponta.destaque === forte),
              {
                x: lado,
                y: "y",
                text: "texto",
                dx: lado === 0 ? -10 : 10,
                textAnchor: lado === 0 ? "end" : "start",
                fill: "var(--color-texto)",
                fontWeight: forte ? 700 : 400,
              },
            ),
          ),
        ),
        Plot.text([{ x: 0, texto: rotuloInicial ?? String(anoInicial) }], {
          x: "x",
          text: "texto",
          frameAnchor: "top",
          dy: -MARGEM_TOPO + 4,
          textAnchor: "end",
          dx: -10,
          fill: "var(--color-texto-secundario)",
          fontWeight: 700,
        }),
        Plot.text([{ x: 1, texto: String(anoFinal) }], {
          x: "x",
          text: "texto",
          frameAnchor: "top",
          dy: -MARGEM_TOPO + 4,
          textAnchor: "start",
          dx: 10,
          fill: "var(--color-texto-secundario)",
          fontWeight: 700,
        }),
        ...(aoSelecionar === undefined
          ? []
          : [
              Plot.link(desenhadas, {
                x1: 0,
                x2: 1,
                y1: (linha: LinhaDePosicao) => linha.inicio ?? 0,
                y2: (linha: LinhaDePosicao) => linha.fim ?? 0,
                stroke: "var(--color-marca)",
                strokeOpacity: 0,
                strokeWidth: 12,
                className: "linhas-slope-clicaveis",
                title: (linha: LinhaDePosicao) =>
                  `${linha.nome}: ${linha.posicaoInicio}º em ${anoInicial}, ${linha.posicaoFim}º em ${anoFinal}`,
              }),
            ]),
      ],
    };
  }, [desenhadas, destaque, formatarValor, anoInicial, anoFinal, rotuloInicial, aoSelecionar]);
  const aoMontar = useCallback(
    (svg: SVGSVGElement | HTMLElement) => {
      if (aoSelecionar === undefined) return undefined;
      const tracos = Array.from(
        svg.querySelectorAll<SVGPathElement>(".linhas-slope-clicaveis path"),
      );
      const ouvintes = tracos.map((traco, indice) => {
        const linha = desenhadas[indice];
        const clicar = () => {
          if (linha !== undefined) aoSelecionar(linha.id);
        };
        const entrar = () => traco.setAttribute("stroke-opacity", "0.15");
        const sair = () => traco.setAttribute("stroke-opacity", "0");
        traco.style.cursor = "pointer";
        traco.addEventListener("click", clicar);
        traco.addEventListener("mouseenter", entrar);
        traco.addEventListener("mouseleave", sair);
        return () => {
          traco.removeEventListener("click", clicar);
          traco.removeEventListener("mouseenter", entrar);
          traco.removeEventListener("mouseleave", sair);
        };
      });
      return () => ouvintes.forEach((limpar) => limpar());
    },
    [desenhadas, aoSelecionar],
  );
  const textoDe = (valor: number | null) => (valor === null ? "sem informação" : formatarValor(valor));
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
      legenda={
        <LegendaGrafico
          titulo="Posição entre as UFs do mesmo porte"
          forma="linha"
          itens={[
            { id: "ganhou", tom: "ganhou", rotulo: "ganhou posição" },
            { id: "manteve", tom: "manteve", rotulo: "manteve a posição" },
            { id: "perdeu", tom: "perdeu", rotulo: "perdeu posição" },
          ]}
        />
      }
      tabela={
        <TabelaEquivalente
          legenda={titulo}
          colunas={[
            "UF",
            `Posição em ${anoInicial}`,
            `Produtividade em ${anoInicial}`,
            `Posição em ${anoFinal}`,
            `Produtividade em ${anoFinal}`,
            "Mudança",
          ]}
          linhas={linhas.map((linha) => [
            aoSelecionar === undefined ? (
              linha.nome
            ) : (
              <Botao
                key={linha.id}
                variante="discreto"
                onClick={() => aoSelecionar(linha.id)}
                aria-label={`Abrir ${linha.nome}`}
              >
                {linha.nome}
              </Botao>
            ),
            linha.posicaoInicio === null ? "sem informação" : `${linha.posicaoInicio}º`,
            textoDe(linha.inicio),
            linha.posicaoFim === null ? "sem informação" : `${linha.posicaoFim}º`,
            textoDe(linha.fim),
            linha.movimento === null ? "sem comparação" : PALAVRA[linha.movimento],
          ])}
        />
      }
    />
  );
}
