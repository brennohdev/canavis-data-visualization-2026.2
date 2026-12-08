import { Botao } from "@/components/ui/botao";
import { Faixa } from "@/components/ui/faixa";
import { Texto } from "@/components/ui/texto";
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
        className="flex w-fit items-center gap-3 rounded-controle bg-superficie px-4 py-2"
      >
        <Texto como="span" tamanho="pequeno" peso="seminegrito">
          Cenário: {partes.join(", ")}
        </Texto>
        <Botao variante="discreto" onClick={onVoltar}>
          voltar ao realizado
        </Botao>
      </div>
    </Faixa>
  );
}
