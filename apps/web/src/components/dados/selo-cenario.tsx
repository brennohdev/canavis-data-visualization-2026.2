import { Botao } from "@/components/ui/botao";
import { Faixa } from "@/components/ui/faixa";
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
    <Faixa>
      <div
        data-cenario="ativo"
        className="flex w-fit items-center gap-3 rounded-controle bg-superficie px-4 py-2 text-sm"
      >
        <span className="font-semibold">Cenário: {partes.join(", ")}</span>
        <Botao variante="discreto" onClick={onVoltar}>
          voltar ao realizado
        </Botao>
      </div>
    </Faixa>
  );
}
