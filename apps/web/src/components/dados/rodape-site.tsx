import { LinkRota } from "@/components/dados/link-rota";
import { SimboloCanaVis } from "@/components/marca/logo";
import { ANO_MAX } from "@/lib/busca";

export function RodapeSite() {
  return (
    <footer className="mt-auto border-t border-borda-suave bg-superficie">
      <div className="mx-auto flex w-full max-w-conteudo flex-wrap items-center justify-between gap-x-8 gap-y-4 px-6 py-6">
        <div className="flex max-w-3xl items-start gap-3">
          <SimboloCanaVis tamanho="pequeno" />
          <div className="space-y-1 text-sm text-texto-secundario">
            <p>
              <span className="font-semibold text-texto">Fontes:</span> IBGE PAM (SIDRA 1612), CONAB,
              ANP, Banco Central (PTAX), ICE açúcar nº 11 via Yahoo Finance e FRED, USDA PSD e CFTC.
            </p>
            <p>
              Produção da PAM até {ANO_MAX}. Cada fonte de mercado informa a própria data na tela
              Mercado. Elaboração: CanaVis, Etapa 3.
            </p>
          </div>
        </div>
        <LinkRota destino="metodologia" variante="contorno">
          Metodologia
        </LinkRota>
      </div>
    </footer>
  );
}
