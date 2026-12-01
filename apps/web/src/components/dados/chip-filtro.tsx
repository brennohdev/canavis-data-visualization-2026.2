import { Botao } from "@/components/ui/botao";

export interface ChipFiltroProps {
  nome: string;
  valor: string;
  onRemover: () => void;
}

export function ChipFiltro({ nome, valor, onRemover }: ChipFiltroProps) {
  return (
    <li className="flex items-center gap-1 rounded-(--radius-card) border border-eixo bg-superficie px-2 text-sm">
      <span>
        {nome}: {valor}
      </span>
      <Botao variante="discreto" aria-label={`Remover filtro ${nome}`} onClick={onRemover}>
        ×
      </Botao>
    </li>
  );
}
