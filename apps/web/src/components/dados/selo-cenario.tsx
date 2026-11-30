import { Botao } from "@/components/ui/botao";
import { textoDoFiltro } from "@/lib/rotulos";

export interface SeloCenarioProps {
  meta?: number;
  cambio?: number;
  ice?: number;
  onVoltar: () => void;
}

export function SeloCenario({ meta, cambio, ice, onVoltar }: SeloCenarioProps) {
  const partes = [
    meta === undefined ? null : `meta ${textoDoFiltro("meta", meta)}`,
    cambio === undefined ? null : `câmbio ${textoDoFiltro("cambio", cambio)}`,
    ice === undefined ? null : `ICE ${textoDoFiltro("ice", ice)}`,
  ].filter((parte) => parte !== null);
  return (
    <div
      data-cenario="ativo"
      className="mx-auto flex max-w-3xl items-center gap-3 rounded-(--radius-card) bg-superficie p-3 text-sm"
    >
      <span className="font-semibold">Cenário: {partes.join(", ")}</span>
      <Botao variante="discreto" onClick={onVoltar}>
        voltar ao realizado
      </Botao>
    </div>
  );
}
