import type { ComponentProps } from "react";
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
    return <p className="leitura text-pretty" aria-live="polite" {...props} />;
  }
  const { itens, visiveis = VISIVEIS_PADRAO } = props;
  if (itens.length === 0) return null;
  return (
    <div className="space-y-2" aria-live="polite">
      <div className="leitura space-y-2 text-pretty">
        {itens.slice(0, visiveis).map((item) => (
          <p key={item.regra_id}>{[item.texto, ...item.limitacoes].join(" ")}</p>
        ))}
      </div>
      <PorQueVejoIsto itens={itens} />
    </div>
  );
}

export function PorQueVejoIsto({ itens }: { itens: readonly ItemLeitura[] }) {
  return (
    <details className="text-sm">
      <summary className="cursor-pointer font-semibold text-marca">Por que vejo isto?</summary>
      <ul className="mt-2 space-y-2 text-texto-secundario">
        {itens.map((item) => (
          <li key={item.regra_id}>
            <span className="font-semibold text-texto">{nomeDaRegra(item.regra_id)}</span> (
            {nomeDoTipo(item.funcao)}):{" "}
            {item.texto}
            {item.evidencias !== undefined &&
              Object.keys(item.evidencias).length > 0 &&
              ` Números usados: ${evidenciasEmTexto(item.evidencias)}.`}
            {item.limitacoes.length > 0 && ` Limitações: ${item.limitacoes.join(" ")}`}
          </li>
        ))}
      </ul>
    </details>
  );
}
