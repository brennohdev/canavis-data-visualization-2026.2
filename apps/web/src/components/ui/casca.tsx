import type { ReactNode } from "react";

export interface CascaProps {
  cabecalho: ReactNode;
  rodape: ReactNode;
  children: ReactNode;
}

export function Casca({ cabecalho, rodape, children }: CascaProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:rounded-controle focus:bg-superficie focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-marca"
      >
        Ir para o conteúdo
      </a>
      {cabecalho}
      {children}
      {rodape}
    </div>
  );
}
