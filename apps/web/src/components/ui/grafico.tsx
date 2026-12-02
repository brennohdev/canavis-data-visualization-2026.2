import * as Plot from "@observablehq/plot";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { RodapeFonte } from "@/components/dados/selo-fonte";
import { Titulo } from "@/components/ui/titulo";
import type { FonteMercado } from "@/lib/api-mercado";

export interface GraficoProps {
  titulo: string;
  subtitulo?: string;
  alt: string;
  opcoes: Plot.PlotOptions;
  tabela: ReactNode;
  fontes?: readonly FonteMercado[];
}

export function Grafico({ titulo, subtitulo, alt, opcoes, tabela, fontes = [] }: GraficoProps) {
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
    no.replaceChildren(svg);
    return () => svg.remove();
  }, [opcoes, largura]);
  return (
    <figure className="flex h-full flex-col gap-3">
      <figcaption className="space-y-0.5">
        <Titulo nivel={2}>{titulo}</Titulo>
        {subtitulo !== undefined && <p className="text-sm text-texto-secundario">{subtitulo}</p>}
      </figcaption>
      <div ref={area} role="img" aria-label={alt} className="w-full text-texto-secundario" />
      <RodapeFonte fontes={fontes} />
      <details className="mt-auto pt-1 text-sm">
        <summary className="cursor-pointer font-semibold text-marca">Ver como tabela</summary>
        <div className="mt-3 max-h-80 overflow-auto rounded-controle border border-borda-suave">
          {tabela}
        </div>
      </details>
    </figure>
  );
}
