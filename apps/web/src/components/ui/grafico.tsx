import * as Plot from "@observablehq/plot";
import { cva, type VariantProps } from "class-variance-authority";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { RodapeFonte } from "@/components/dados/selo-fonte";
import { Titulo } from "@/components/ui/titulo";
import type { FonteMercado } from "@/lib/api-mercado";
export const HACHURA_AUSENTE = "url(#hachura-ausente)";
export const ESTILO_GRAFICO = {
  fontFamily: "var(--font-sans)",
  fontSize: "var(--text-sm)",
  background: "transparent",
};
const pergunta = cva("", {
  variants: {
    enfase: {
      padrao: "",
      pergunta: "text-lg leading-snug font-semibold text-balance text-texto",
    },
  },
  defaultVariants: { enfase: "padrao" },
});
export interface GraficoProps extends VariantProps<typeof pergunta> {
  titulo: string;
  subtitulo?: string;
  alt: string;
  opcoes: Plot.PlotOptions;
  tabela: ReactNode;
  fontes?: readonly FonteMercado[];
  fonteTexto?: string;
  clicavel?: string;
  legenda?: ReactNode;
  nota?: string;
  aoMontar?: (svg: SVGSVGElement | HTMLElement) => void | (() => void);
}
const PADRAO_HACHURA =
  '<defs><pattern id="hachura-ausente" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
  '<rect width="6" height="6" fill="var(--color-ausente)"/>' +
  '<rect width="2" height="6" fill="var(--color-superficie)" fill-opacity="0.65"/></pattern></defs>';
export function Grafico({
  titulo,
  subtitulo,
  alt,
  opcoes,
  tabela,
  fontes = [],
  fonteTexto,
  clicavel,
  legenda,
  nota,
  enfase,
  aoMontar,
}: GraficoProps) {
  const area = useRef<HTMLDivElement>(null);
  const [largura, setLargura] = useState<number | undefined>(undefined);
  useEffect(() => {
    const no = area.current;
    if (no === null || typeof ResizeObserver === "undefined") return;
    const observador = new ResizeObserver(([entrada]) => {
      const medida = Math.floor(entrada?.contentRect.width ?? 0);
      if (medida > 0) setLargura(medida);
    });
    observador.observe(no);
    return () => observador.disconnect();
  }, []);
  useEffect(() => {
    const no = area.current;
    if (no === null) return;
    const svg = Plot.plot({ ...opcoes, width: largura ?? opcoes.width });
    svg.setAttribute("aria-hidden", "true");
    svg.insertAdjacentHTML("afterbegin", PADRAO_HACHURA);
    no.replaceChildren(svg);
    const limpar = aoMontar?.(svg);
    return () => {
      limpar?.();
      svg.remove();
    };
  }, [opcoes, largura, aoMontar]);
  const Cabecalho = enfase === "pergunta" ? "h2" : undefined;
  return (
    <figure className="flex h-full flex-col gap-3">
      <figcaption className="space-y-0.5">
        {Cabecalho === undefined ? (
          <Titulo nivel={2}>{titulo}</Titulo>
        ) : (
          <Cabecalho className={pergunta({ enfase })}>{titulo}</Cabecalho>
        )}
        {subtitulo !== undefined && <p className="text-sm text-texto-secundario">{subtitulo}</p>}
        {clicavel !== undefined && (
          <p className="flex items-center gap-1.5 pt-1 text-sm text-texto-secundario">
            <span
              aria-hidden="true"
              className="inline-flex size-4 shrink-0 items-center justify-center rounded-full border border-eixo text-xs font-bold text-texto-secundario"
            >
              i
            </span>
            {clicavel}
          </p>
        )}
      </figcaption>
      <div ref={area} role="img" aria-label={alt} className="w-full text-texto-secundario" />
      {legenda}
      <RodapeFonte fontes={fontes} />
      {fonteTexto !== undefined && (
        <p className="border-t border-borda-suave pt-3 text-sm text-texto-secundario">
          {fonteTexto}
        </p>
      )}
      {nota !== undefined && <p className="text-sm text-texto-secundario">{nota}</p>}
      <details className="mt-auto pt-1 text-sm">
        <summary className="cursor-pointer font-semibold text-marca">Ver como tabela</summary>
        <div className="mt-3 max-h-80 overflow-auto rounded-controle border border-borda-suave">
          {tabela}
        </div>
      </details>
    </figure>
  );
}
