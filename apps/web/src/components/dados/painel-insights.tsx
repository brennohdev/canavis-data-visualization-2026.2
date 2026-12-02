import { Carregando } from "@/components/dados/estado-consulta";
import { PainelLeitura } from "@/components/dados/painel-leitura";
import type { InsightsResposta } from "@/lib/api";
export interface PainelInsightsProps {
  insights: InsightsResposta | undefined;
  carregando?: boolean;
}
export function PainelInsights({ insights, carregando = false }: PainelInsightsProps) {
  if (carregando) return <Carregando />;
  return <PainelLeitura variante="completo" itens={insights?.itens ?? []} />;
}
