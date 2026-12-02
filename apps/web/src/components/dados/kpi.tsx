import { cva } from "class-variance-authority";
import { Card } from "@/components/ui/card";
import { Texto } from "@/components/ui/texto";

export interface VariacaoKpi {
  valor: number;
  texto: string;
  contexto: string;
}

export interface KpiProps {
  rotulo: string;
  valor: string;
  unidade?: string;
  detalhe?: { rotulo: string; valor: string };
  variacao?: VariacaoKpi;
}

type Direcao = "alta" | "queda" | "estavel";

const direcao = cva("flex items-center gap-1.5 text-sm font-semibold", {
  variants: {
    sentido: {
      alta: "text-marca",
      queda: "text-abaixo-texto",
      estavel: "text-neutro-dado-texto",
    },
  },
});

const SETA: Record<Direcao, string> = { alta: "▲", queda: "▼", estavel: "■" };
const PALAVRA: Record<Direcao, string> = { alta: "Alta de", queda: "Queda de", estavel: "Estável," };

function sentidoDe(valor: number): Direcao {
  if (valor > 0) return "alta";
  if (valor < 0) return "queda";
  return "estavel";
}

export function Kpi({ rotulo, valor, unidade, detalhe, variacao }: KpiProps) {
  const sentido = variacao === undefined ? undefined : sentidoDe(variacao.valor);
  return (
    <Card espaco="compacto">
      <Texto tom="secundario" tamanho="pequeno">
        {rotulo}
      </Texto>
      <div className="flex flex-wrap items-baseline gap-x-2">
        <p data-kpi className="text-destaque leading-none font-bold tracking-tight">
          {valor}
        </p>
        {unidade !== undefined && (
          <span className="text-sm text-texto-secundario">{unidade}</span>
        )}
      </div>
      {variacao !== undefined && sentido !== undefined && (
        <p data-direcao={sentido} className={direcao({ sentido })}>
          <span aria-hidden="true" className="text-xs">
            {SETA[sentido]}
          </span>
          <span className="sr-only">{PALAVRA[sentido]}</span>
          <span className="num">{variacao.texto}</span>
          <span className="font-normal text-texto-secundario">{variacao.contexto}</span>
        </p>
      )}
      {detalhe && (
        <Texto tom="secundario" tamanho="pequeno">
          {detalhe.rotulo}: <span className="num">{detalhe.valor}</span>
        </Texto>
      )}
    </Card>
  );
}
