import * as Plot from "@observablehq/plot";
import { useCallback, useMemo } from "react";
import { Botao } from "@/components/ui/botao";
import { Grafico } from "@/components/ui/grafico";
import { PALAVRA_CLASSE, type ClasseInclinacao } from "@/components/ui/grafico-inclinacao";
import { LegendaGrafico } from "@/components/ui/legenda-grafico";
import { TabelaEquivalente } from "@/components/ui/tabela-equivalente";

export interface PontoDoPainel {
  ano: number;
  valor: number | null;
}

export interface PainelMultiplo {
  id: string;
  rotulo: string;
  classe: ClasseInclinacao;
  leitura?: string;
  aviso?: string;
  pontos: readonly PontoDoPainel[];
}

export interface GraficoMultiplosProps {
  titulo: string;
  subtitulo?: string;
  alt: string;
  unidade: string;
  paineis: readonly PainelMultiplo[];
  referencia: { rotulo: string; pontos: readonly PontoDoPainel[] };
  anoInicial: number;
  anoFinal: number;
  anoMarco: number;
  colunas?: number;
  janela: number;
  formatarValor: (valor: number) => string;
  aoSelecionar?: (id: string) => void;
  clicavel?: string;
  fonteTexto?: string;
  nota?: string;
}

const COR_DA_CLASSE: Record<ClasseInclinacao, string> = {
  sobe: "var(--color-marca)",
  cai: "var(--color-abaixo)",
  estavel: "var(--color-neutro-dado)",
  indefinida: "var(--color-neutro-dado)",
};
const COR_DO_TEXTO: Record<ClasseInclinacao, string> = {
  sobe: "var(--color-marca)",
  cai: "var(--color-abaixo-texto)",
  estavel: "var(--color-neutro-dado-texto)",
  indefinida: "var(--color-neutro-dado-texto)",
};
const ALTURA_PAINEL = 128;

interface Linha {
  id: string;
  coluna: number;
  linha: number;
  ano: number;
  valor: number;
  classe: ClasseInclinacao;
}

export function GraficoMultiplos({
  titulo,
  subtitulo,
  alt,
  unidade,
  paineis,
  referencia,
  anoInicial,
  anoFinal,
  anoMarco,
  colunas = 5,
  janela,
  formatarValor,
  aoSelecionar,
  clicavel,
  fonteTexto,
  nota,
}: GraficoMultiplosProps) {
  const opcoes = useMemo<Plot.PlotOptions>(() => {
    const celulas = paineis.map((painel, indice) => ({
      ...painel,
      coluna: indice % colunas,
      linha: Math.floor(indice / colunas),
    }));
    const linhasTotais = Math.max(1, Math.ceil(paineis.length / colunas));
    const pontos: Linha[] = celulas.flatMap((celula) =>
      celula.pontos.flatMap((ponto) =>
        ponto.valor === null
          ? []
          : [
              {
                id: celula.id,
                coluna: celula.coluna,
                linha: celula.linha,
                ano: ponto.ano,
                valor: ponto.valor,
                classe: celula.classe,
              },
            ],
      ),
    );
    const base = celulas.flatMap((celula) =>
      referencia.pontos.flatMap((ponto) =>
        ponto.valor === null
          ? []
          : [{ coluna: celula.coluna, linha: celula.linha, ano: ponto.ano, valor: ponto.valor }],
      ),
    );
    const maximo = Math.max(1, ...pontos.map((ponto) => ponto.valor), ...base.map((p) => p.valor));
    const topo = Math.ceil((maximo * 1.05) / 20) * 20;
    const ultimos = celulas.flatMap((celula) => {
      const validos = celula.pontos.filter((ponto) => ponto.valor !== null);
      const ultimo = validos[validos.length - 1];
      return ultimo === undefined
        ? []
        : [{ coluna: celula.coluna, linha: celula.linha, ano: ultimo.ano, valor: ultimo.valor ?? 0, classe: celula.classe }];
    });
    return {
      height: linhasTotais * ALTURA_PAINEL + 36,
      marginLeft: 34,
      marginRight: 14,
      marginTop: 4,
      marginBottom: 26,
      style: { fontFamily: "var(--font-sans)", fontSize: "11px", background: "transparent" },
      x: { domain: [anoInicial, anoFinal], ticks: [anoInicial, anoMarco, anoFinal], tickFormat: (ano: number) => `’${String(ano).slice(-2)}`, label: null, tickSize: 3 },
      y: { domain: [0, topo], ticks: 3, label: null, tickSize: 0, grid: true },
      fx: { domain: Array.from({ length: colunas }, (_, i) => i), axis: null, padding: 0.16 },
      fy: { domain: Array.from({ length: linhasTotais }, (_, i) => i), axis: null, padding: 0.1 },
      marks: [
        Plot.rect(celulas, {
          fx: "coluna",
          fy: "linha",
          x1: anoInicial,
          x2: anoFinal,
          y1: 0,
          y2: topo,
          fill: "none",
          stroke: "var(--color-borda-suave)",
        }),
        Plot.ruleX(celulas, {
          x: anoMarco,
          fx: "coluna",
          fy: "linha",
          stroke: "var(--color-eixo)",
          strokeDasharray: "3 3",
          strokeOpacity: 0.7,
        }),
        Plot.line(base, {
          x: "ano",
          y: "valor",
          fx: "coluna",
          fy: "linha",
          curve: "linear",
          stroke: "var(--color-neutro-dado)",
          strokeDasharray: "4 3",
          strokeWidth: 1.25,
        }),
        Plot.line(pontos, {
          x: "ano",
          y: "valor",
          fx: "coluna",
          fy: "linha",
          z: "id",
          curve: "linear",
          stroke: (ponto: Linha) => COR_DA_CLASSE[ponto.classe],
          strokeWidth: 2.25,
          strokeLinejoin: "round",
        }),
        Plot.dot(ultimos, {
          x: "ano",
          y: "valor",
          fx: "coluna",
          fy: "linha",
          fill: (ponto: { classe: ClasseInclinacao }) => COR_DA_CLASSE[ponto.classe],
          r: 3,
        }),
        Plot.text(celulas, {
          fx: "coluna",
          fy: "linha",
          text: "rotulo",
          frameAnchor: "top-left",
          dx: 6,
          dy: 6,
          fontWeight: 700,
          fill: "var(--color-texto)",
          stroke: "var(--color-superficie)",
          strokeWidth: 3,
          fontSize: 12,
        }),
        Plot.text(celulas, {
          fx: "coluna",
          fy: "linha",
          text: (celula: PainelMultiplo) => PALAVRA_CLASSE[celula.classe],
          frameAnchor: "top-left",
          dx: 6,
          dy: 21,
          fontWeight: 600,
          fill: (celula: PainelMultiplo) => COR_DO_TEXTO[celula.classe],
          stroke: "var(--color-superficie)",
          strokeWidth: 3,
        }),
        ...(aoSelecionar === undefined
          ? []
          : [
              Plot.frame({ stroke: "none", fill: "none" }),
              Plot.rect(celulas, {
                fx: "coluna",
                fy: "linha",
                x1: anoInicial,
                x2: anoFinal,
                y1: 0,
                y2: topo,
                fill: "var(--color-marca)",
                fillOpacity: 0,
                className: "paineis-clicaveis",
                title: (celula: PainelMultiplo) => celula.rotulo,
              }),
            ]),
      ],
    };
  }, [paineis, referencia, anoInicial, anoFinal, anoMarco, colunas, aoSelecionar]);
  const aoMontar = useCallback(
    (svg: SVGSVGElement | HTMLElement) => {
      if (aoSelecionar === undefined) return undefined;
      const retangulos = Array.from(
        svg.querySelectorAll<SVGRectElement>(".paineis-clicaveis rect"),
      );
      const ouvintes = retangulos.map((retangulo, indice) => {
        const painel = paineis[indice];
        const clicar = () => {
          if (painel !== undefined) aoSelecionar(painel.id);
        };
        const entrar = () => retangulo.setAttribute("fill-opacity", "0.08");
        const sair = () => retangulo.setAttribute("fill-opacity", "0");
        retangulo.style.cursor = "pointer";
        retangulo.addEventListener("click", clicar);
        retangulo.addEventListener("mouseenter", entrar);
        retangulo.addEventListener("mouseleave", sair);
        return () => {
          retangulo.removeEventListener("click", clicar);
          retangulo.removeEventListener("mouseenter", entrar);
          retangulo.removeEventListener("mouseleave", sair);
        };
      });
      return () => ouvintes.forEach((limpar) => limpar());
    },
    [paineis, aoSelecionar],
  );
  const valorEm = (painel: PainelMultiplo, ano: number) => {
    const valor = painel.pontos.find((ponto) => ponto.ano === ano)?.valor ?? null;
    return valor === null ? "sem informação" : formatarValor(valor);
  };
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
          titulo={`Tendência dos últimos ${janela} anos`}
          forma="linha"
          itens={[
            { id: "sobe", tom: "ganhou", rotulo: "sobe" },
            { id: "estavel", tom: "manteve", rotulo: "estável" },
            { id: "cai", tom: "perdeu", rotulo: "cai" },
          ]}
        />
      }
      tabela={
        <TabelaEquivalente
          legenda={`${titulo} (${unidade})`}
          colunas={[
            "Microrregião",
            `Em ${anoMarco}`,
            `Em ${anoFinal}`,
            `Tendência dos últimos ${janela} anos`,
            "Variação por ano e margem de incerteza",
          ]}
          linhas={paineis.map((painel) => [
            aoSelecionar === undefined ? (
              painel.rotulo
            ) : (
              <Botao
                key={painel.id}
                variante="discreto"
                onClick={() => aoSelecionar(painel.id)}
                aria-label={`Abrir ${painel.rotulo}`}
              >
                {painel.rotulo}
              </Botao>
            ),
            valorEm(painel, anoMarco),
            valorEm(painel, anoFinal),
            PALAVRA_CLASSE[painel.classe],
            [painel.leitura ?? "sem estimativa", painel.aviso].filter(Boolean).join(". "),
          ])}
        />
      }
    />
  );
}
