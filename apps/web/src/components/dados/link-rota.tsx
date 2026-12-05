import type { ReactNode } from "react";
import { LinkTexto } from "@/components/ui/link-texto";
import type { Rota } from "@/lib/busca";
import { useDestino } from "@/lib/navegacao";
import { ancoraDeIndicador } from "@/lib/persistencia";

export type LinkRotaProps = (
  | { destino: "panorama" }
  | { destino: "uf"; sigla: string }
  | { destino: "microrregiao"; cod: string }
  | { destino: "municipio"; cod: string }
  | { destino: "municipios" }
  | { destino: "cenarios" }
  | { destino: "mercado" }
  | { destino: "prioridades" }
  | { destino: "metodologia" }
) & {
  tamanho?: "base" | "pequeno";
  variante?: "texto" | "navegacao" | "marca" | "contorno";
  atual?: boolean;
  children: ReactNode;
};

function caminhoDe(props: LinkRotaProps): string {
  switch (props.destino) {
    case "panorama":
      return "/";
    case "uf":
      return `/uf/${encodeURIComponent(props.sigla)}`;
    case "microrregiao":
      return `/microrregiao/${encodeURIComponent(props.cod)}`;
    case "municipio":
      return `/municipio/${encodeURIComponent(props.cod)}`;
    default:
      return `/${props.destino}`;
  }
}

export function LinkRota(props: LinkRotaProps) {
  const destino: Rota = props.destino;
  const herdada = useDestino(destino);
  const ancora = ancoraDeIndicador(herdada, destino);
  return (
    <LinkTexto
      to={caminhoDe(props)}
      search={herdada}
      hash={ancora}
      tamanho={props.tamanho}
      variante={props.variante}
      atual={props.atual}
      activeOptions={{ exact: true, includeSearch: false }}
    >
      {props.children}
    </LinkTexto>
  );
}
