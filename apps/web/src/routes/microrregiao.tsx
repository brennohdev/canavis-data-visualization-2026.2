import { EstadoDaVisao } from "@/components/dados/estado-da-visao";
import { LinkRota } from "@/components/dados/link-rota";
import { Pagina } from "@/components/ui/pagina";
import { Titulo } from "@/components/ui/titulo";
import type { Ref } from "@/lib/busca";
import { useBuscaAtual } from "@/lib/navegacao";
import { PainelPanorama } from "@/routes/painel-panorama";

export function TelaMicrorregiao({ cod, ano, ref }: { cod: string; ano: number; ref: Ref }) {
  const busca = useBuscaAtual();
  return (
    <Pagina>
      <LinkRota destino="uf" sigla="PB" tamanho="pequeno">
        Voltar para a Paraíba
      </LinkRota>
      <Titulo nivel={1}>Microrregião {cod}</Titulo>
      <PainelPanorama territorio={`microrregiao:${cod}`} ano={ano} ref={ref} />
      <LinkRota destino="municipios">Ver os municípios</LinkRota>
      <EstadoDaVisao rota="microrregiao" busca={busca} />
    </Pagina>
  );
}
