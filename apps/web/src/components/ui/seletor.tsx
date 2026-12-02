import { useId, type ComponentProps } from "react";

export interface OpcaoSeletor {
  valor: string;
  rotulo: string;
}

export type SeletorProps = Omit<
  ComponentProps<"select">,
  "className" | "style" | "onChange" | "value" | "children"
> & {
  rotulo: string;
  opcoes: readonly OpcaoSeletor[];
  valor: string;
  onChange: (valor: string) => void;
};

export function Seletor({ rotulo, opcoes, valor, onChange, id, ...props }: SeletorProps) {
  const gerado = useId();
  const identificador = id ?? gerado;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={identificador} className="text-sm font-medium text-texto-secundario">
        {rotulo}
      </label>
      <select
        id={identificador}
        className="h-10 cursor-pointer rounded-controle border border-eixo bg-superficie px-3 text-sm text-texto transition-colors hover:border-marca"
        value={valor}
        onChange={(evento) => onChange(evento.target.value)}
        {...props}
      >
        {opcoes.map((opcao) => (
          <option key={opcao.valor} value={opcao.valor}>
            {opcao.rotulo}
          </option>
        ))}
      </select>
    </div>
  );
}
