import type { ReactNode } from "react";
import { Titulo } from "@/components/ui/titulo";

export interface CabecalhoPaginaProps {
  sobretitulo?: string;
  titulo: string;
  children?: ReactNode;
}

export function CabecalhoPagina({ sobretitulo, titulo, children }: CabecalhoPaginaProps) {
  return (
    <div className="max-w-4xl space-y-3">
      {sobretitulo !== undefined && (
        <p className="flex items-center gap-2 text-sm font-semibold tracking-wide text-marca uppercase">
          <span aria-hidden="true" className="faixa-marca h-1 w-6 rounded-full" />
          {sobretitulo}
        </p>
      )}
      <Titulo nivel={1}>{titulo}</Titulo>
      {children !== undefined && (
        <div className="space-y-1 text-base text-texto-secundario">{children}</div>
      )}
    </div>
  );
}
