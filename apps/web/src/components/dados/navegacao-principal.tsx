import { LinkRota } from "@/components/dados/link-rota";
import type { Rota } from "@/lib/busca";
import { useNaoEncontrada, useRotaAtual } from "@/lib/navegacao";

type Secao = "panorama" | "cenarios" | "mercado" | "prioridades" | "metodologia";

const SECAO_DA_ROTA: Record<Rota, Secao> = {
  panorama: "panorama",
  uf: "panorama",
  microrregiao: "panorama",
  municipio: "panorama",
  municipios: "panorama",
  cenarios: "cenarios",
  mercado: "mercado",
  prioridades: "prioridades",
  metodologia: "metodologia",
};

const ITENS: readonly { destino: Secao; rotulo: string }[] = [
  { destino: "panorama", rotulo: "Panorama" },
  { destino: "cenarios", rotulo: "Cenários" },
  { destino: "mercado", rotulo: "Mercado" },
  { destino: "prioridades", rotulo: "Prioridades" },
  { destino: "metodologia", rotulo: "Metodologia" },
];

export function NavegacaoPrincipal() {
  const naoEncontrada = useNaoEncontrada();
  const secao = SECAO_DA_ROTA[useRotaAtual()];
  return (
    <nav aria-label="Principal">
      <ul className="flex items-center gap-1">
        {ITENS.map((item) => (
          <li key={item.destino}>
            <LinkRota destino={item.destino} variante="navegacao" atual={!naoEncontrada && item.destino === secao}>
              {item.rotulo}
            </LinkRota>
          </li>
        ))}
      </ul>
    </nav>
  );
}
