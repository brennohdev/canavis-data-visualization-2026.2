import { Carregando } from "@/components/dados/estado-consulta";
import type { InsightsResposta } from "@/lib/api";
const VISIVEIS = 2;
export interface PainelInsightsProps {
  insights: InsightsResposta | undefined;
  carregando?: boolean;
}
export function PainelInsights({ insights, carregando = false }: PainelInsightsProps) {
  if (carregando) return <Carregando />;
  const itens = insights?.itens ?? [];
  if (itens.length === 0) return null;
  const visiveis = itens.slice(0, VISIVEIS);
  return (
    <div className="space-y-2" aria-live="polite">
      <div className="leitura space-y-2 text-pretty">
        {visiveis.map((item) => (
          <p key={item.regra_id}>{[item.texto, ...item.limitacoes].join(" ")}</p>
        ))}
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer font-semibold text-marca">Por que vejo isto?</summary>
        <ul className="mt-2 space-y-2 text-texto-secundario">
          {itens.map((item) => (
            <li key={item.regra_id}>
              <span className="font-semibold text-texto">Regra {item.regra_id}</span> ({item.funcao}):{" "}
              {item.texto}
              {item.limitacoes.length > 0 && ` Limitações: ${item.limitacoes.join(" ")}`}
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
