import { LinkRota } from "@/components/dados/link-rota";
import { SimboloCanaVis } from "@/components/marca/logo";
import { Texto } from "@/components/ui/texto";
import { ANO_MAX } from "@/lib/busca";
export function RodapeSite() {
  return (
    <footer className="mt-auto border-t border-borda-suave bg-superficie">
      <div className="mx-auto flex w-full max-w-conteudo flex-wrap items-center justify-between gap-x-8 gap-y-4 px-6 py-6">
        <div className="flex max-w-3xl items-start gap-3">
          <SimboloCanaVis tamanho="pequeno" />
          <div className="space-y-1">
            <Texto tamanho="pequeno" tom="secundario">
              <Texto como="span" tamanho="herdado" peso="seminegrito" tom="padrao">
                Fontes:
              </Texto>{" "}
              IBGE (Produção Agrícola Municipal), Conab, ANP, Banco Central (dólar PTAX), açúcar nº
              11 da bolsa ICE (via Yahoo Finance e FRED), USDA e CFTC.
            </Texto>
            <Texto tamanho="pequeno" tom="secundario">
              Produção municipal do IBGE até {ANO_MAX}. Cada fonte de mercado informa a própria
              data na tela Mercado. Veja licenças e datas na Metodologia.
            </Texto>
          </div>
        </div>
        <LinkRota destino="metodologia" variante="contorno">
          Metodologia
        </LinkRota>
      </div>
    </footer>
  );
}
