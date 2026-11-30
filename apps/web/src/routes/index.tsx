import { EstadoDaVisao } from "@/components/dados/estado-da-visao";
import { LinkRota } from "@/components/dados/link-rota";
import { Pagina } from "@/components/ui/pagina";
import { Titulo } from "@/components/ui/titulo";
import type { Ref } from "@/lib/busca";
import { useBuscaAtual } from "@/lib/navegacao";
import { PainelPanorama } from "@/routes/painel-panorama";

export function TelaInicio({ ano, ref }: { ano: number; ref: Ref }) {
  const busca = useBuscaAtual();
  return (
    <Pagina>
      <Titulo nivel={1}>CanaVis</Titulo>
      <PainelPanorama territorio="uf:25" ano={ano} ref={ref} />
      <LinkRota destino="uf" sigla="PB">
        Ver a Paraíba
      </LinkRota>
      <LinkRota destino="municipios">Ver os municípios</LinkRota>
      <EstadoDaVisao rota="panorama" busca={busca} />
    </Pagina>
  );
}
