import { Botao } from "@/components/ui/botao";

export interface ChipFiltroProps {
  nome: string;
  valor: string;
  onRemover: () => void;
}

export function ChipFiltro({ nome, valor, onRemover }: ChipFiltroProps) {
  return (
    <li className="flex items-center gap-1 rounded-full border border-borda-suave bg-marca-clara py-0.5 pr-1.5 pl-3 text-sm text-texto">
      <span>
        {nome}: {valor}
      </span>
      <Botao variante="discreto" aria-label={`Remover filtro ${nome}`} onClick={onRemover}>
        ×
      </Botao>
    </li>
  );
}
