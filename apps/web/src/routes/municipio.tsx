import { EstadoDaVisao } from "@/components/dados/estado-da-visao";
import { LinkRota } from "@/components/dados/link-rota";
import { Pagina } from "@/components/ui/pagina";
import { Titulo } from "@/components/ui/titulo";
import type { Ref } from "@/lib/busca";
import { useBuscaAtual } from "@/lib/navegacao";
import { PainelPanorama } from "@/routes/painel-panorama";

export function TelaMunicipio({ cod, ano, ref }: { cod: string; ano: number; ref: Ref }) {
  const busca = useBuscaAtual();
  return (
    <Pagina>
      <LinkRota destino="municipios" tamanho="pequeno">
        Voltar para os municípios
      </LinkRota>
      <Titulo nivel={1}>Município {cod}</Titulo>
      <PainelPanorama territorio={`municipio:${cod}`} ano={ano} ref={ref} />
      <EstadoDaVisao rota="municipio" busca={busca} />
    </Pagina>
  );
}
