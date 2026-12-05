import { useId } from "react";
import type { OpcaoSeletor } from "@/components/ui/seletor";

export interface ControleSegmentadoProps {
  rotulo: string;
  opcoes: readonly OpcaoSeletor[];
  valor: string;
  onChange: (valor: string) => void;
}

export function ControleSegmentado({ rotulo, opcoes, valor, onChange }: ControleSegmentadoProps) {
  const identificador = useId();
  return (
    <div className="flex flex-col gap-1">
      <span id={identificador} className="text-sm font-medium text-texto-secundario">
        {rotulo}
      </span>
      <div
        role="radiogroup"
        aria-labelledby={identificador}
        className="inline-flex h-10 items-center gap-0.5 rounded-controle border border-eixo bg-superficie p-0.5"
      >
        {opcoes.map((opcao) => (
          <label key={opcao.valor} className="relative flex h-full cursor-pointer">
            <input
              type="radio"
              name={identificador}
              value={opcao.valor}
              checked={opcao.valor === valor}
              onChange={() => onChange(opcao.valor)}
              className="peer sr-only"
            />
            <span className="flex items-center rounded-[calc(var(--radius-controle)-2px)] px-3 text-sm font-medium text-texto-secundario transition-colors hover:bg-marca-clara peer-checked:bg-marca peer-checked:font-semibold peer-checked:text-superficie peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-foco">
              {opcao.rotulo}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
