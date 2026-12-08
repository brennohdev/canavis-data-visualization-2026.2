import { Carregando } from "@/components/dados/estado-consulta";
import { PainelLeitura } from "@/components/dados/painel-leitura";
import type { InsightsResposta } from "@/lib/api";
export interface PainelInsightsProps {
  insights: InsightsResposta | undefined;
  carregando?: boolean;
  aoTentarDeNovo?: () => void;
}
export function PainelInsights({
  insights,
  carregando = false,
  aoTentarDeNovo,
}: PainelInsightsProps) {
  if (carregando) return <Carregando aoTentarDeNovo={aoTentarDeNovo} />;
  return <PainelLeitura variante="completo" itens={insights?.itens ?? []} />;
}
