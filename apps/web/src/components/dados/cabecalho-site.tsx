import type { ReactNode } from "react";
import { LinkRota } from "@/components/dados/link-rota";
import { NavegacaoPrincipal } from "@/components/dados/navegacao-principal";
import { Logo } from "@/components/marca/logo";

export function CabecalhoSite({ children }: { children?: ReactNode }) {
  return (
    <header className="cabecalho-sombra relative bg-superficie">
      <div aria-hidden="true" className="faixa-marca h-1" />
      <div className="mx-auto flex w-full max-w-conteudo items-center justify-between gap-6 px-6 py-3">
        <div className="flex items-center gap-5">
          <LinkRota destino="panorama" variante="marca">
            <Logo tamanho="medio" />
          </LinkRota>
          <span
            aria-hidden="true"
            className="hidden h-7 w-px bg-borda-suave xl:block"
          />
          <p className="hidden text-sm text-texto-secundario xl:block">
            Benchmarking regional da cana-de-açúcar
          </p>
        </div>
        <NavegacaoPrincipal />
      </div>
      {children}
    </header>
  );
}
