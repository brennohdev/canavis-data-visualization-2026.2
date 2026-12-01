import { LinkRota } from "@/components/dados/link-rota";

export function NavegacaoPrincipal() {
  return (
    <nav aria-label="Principal" className="mx-auto flex max-w-3xl gap-4 p-6 pb-0">
      <LinkRota destino="panorama">Panorama</LinkRota>
      <LinkRota destino="cenarios">Cenários</LinkRota>
      <LinkRota destino="mercado">Mercado</LinkRota>
      <LinkRota destino="prioridades">Prioridades</LinkRota>
      <LinkRota destino="metodologia">Metodologia</LinkRota>
    </nav>
  );
}
