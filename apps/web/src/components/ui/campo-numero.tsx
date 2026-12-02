import { useId, useState, type ComponentProps } from "react";

export type CampoNumeroProps = Omit<
  ComponentProps<"input">,
  "className" | "style" | "onChange" | "value" | "type" | "min" | "max"
> & {
  rotulo: string;
  valor: number | undefined;
  min?: number;
  max?: number;
  onChange: (valor: number | undefined) => void;
};

export function CampoNumero({
  rotulo,
  valor,
  min,
  max,
  onChange,
  id,
  ...props
}: CampoNumeroProps) {
  const gerado = useId();
  const identificador = id ?? gerado;
  const [texto, setTexto] = useState(valor === undefined ? "" : String(valor));
  const [anterior, setAnterior] = useState(valor);
  if (valor !== anterior) {
    setAnterior(valor);
    if (valor !== undefined || texto !== "") setTexto(valor === undefined ? "" : String(valor));
  }
  function aoMudar(novo: string) {
    setTexto(novo);
    if (novo === "") {
      onChange(undefined);
      return;
    }
    const numero = Number(novo);
    const dentro =
      Number.isFinite(numero) &&
      (min === undefined || numero >= min) &&
      (max === undefined || numero <= max);
    if (dentro) onChange(numero);
  }
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={identificador} className="text-sm font-medium text-texto-secundario">
        {rotulo}
      </label>
      <input
        id={identificador}
        type="number"
        className="h-10 w-28 rounded-controle border border-eixo bg-superficie px-3 text-sm text-texto transition-colors hover:border-marca"
        min={min}
        max={max}
        value={texto}
        onChange={(evento) => aoMudar(evento.target.value)}
        {...props}
      />
    </div>
  );
}
