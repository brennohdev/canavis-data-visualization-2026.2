import type { ComponentProps } from "react";
import { Texto } from "@/components/ui/texto";
import { evidenciasEmTexto, nomeDaRegra, nomeDoTipo } from "@/lib/leitura";
export interface ItemLeitura {
  regra_id: string;
  funcao: string;
  texto: string;
  limitacoes: readonly string[];
  evidencias?: Readonly<Record<string, string | number>>;
}
type PainelTexto = Omit<ComponentProps<"p">, "className" | "style" | "aria-live"> & {
  variante?: undefined;
};
interface PainelCompleto {
  variante: "completo";
  itens: readonly ItemLeitura[];
  visiveis?: number;
}
export type PainelLeituraProps = PainelTexto | PainelCompleto;
const VISIVEIS_PADRAO = 2;
export function PainelLeitura(props: PainelLeituraProps) {
  if (props.variante !== "completo") {
    return (
      <div className="leitura text-pretty" aria-live="polite">
        <Texto tamanho="leitura" {...props} />
      </div>
    );
  }
  const { itens, visiveis = VISIVEIS_PADRAO } = props;
  if (itens.length === 0) return null;
  return (
    <div className="space-y-2" aria-live="polite">
      <div className="leitura space-y-2 text-pretty">
        {itens.slice(0, visiveis).map((item) => (
          <Texto key={item.regra_id} tamanho="leitura">
            {[item.texto, ...item.limitacoes].join(" ")}
          </Texto>
        ))}
      </div>
      <PorQueVejoIsto itens={itens} />
    </div>
  );
}
export function PorQueVejoIsto({ itens }: { itens: readonly ItemLeitura[] }) {
  return (
    <details>
      <Texto
        como="summary"
        tamanho="pequeno"
        peso="seminegrito"
        tom="marca"
        interativo
      >
        Por que vejo isto?
      </Texto>
      <ul className="mt-2 space-y-2">
        {itens.map((item) => (
          <Texto como="li" key={item.regra_id} tamanho="pequeno" tom="secundario">
            <Texto
              como="span"
              tamanho="herdado"
              peso="seminegrito"
              tom="padrao"
            >
              {nomeDaRegra(item.regra_id)}
            </Texto>{" "}
            ({nomeDoTipo(item.funcao)}): {item.texto}
            {item.evidencias !== undefined &&
              Object.keys(item.evidencias).length > 0 &&
              ` Números usados: ${evidenciasEmTexto(item.evidencias)}.`}
            {item.limitacoes.length > 0 && ` Limitações: ${item.limitacoes.join(" ")}`}
          </Texto>
        ))}
      </ul>
    </details>
  );
}
