import { Card } from "@/components/ui/card";
import { Texto, type TextoProps } from "@/components/ui/texto";
export interface VariacaoKpi {
  valor: number;
  texto: string;
  contexto: string;
  palavra?: string;
}
export interface KpiProps {
  rotulo: string;
  valor: string;
  unidade?: string;
  detalhe?: { rotulo: string; valor: string };
  outros?: readonly { rotulo: string; valor: string }[];
  variacao?: VariacaoKpi;
  marcado?: string;
}
type Direcao = "alta" | "queda" | "estavel";
const SETA: Record<Direcao, string> = { alta: "▲", queda: "▼", estavel: "■" };
const PALAVRA: Record<Direcao, string> = { alta: "Alta de", queda: "Queda de", estavel: "Estável," };
const TOM: Record<Direcao, TextoProps["tom"]> = {
  alta: "marca",
  queda: "erro",
  estavel: "neutro",
};
function sentidoDe(valor: number): Direcao {
  if (valor > 0) return "alta";
  if (valor < 0) return "queda";
  return "estavel";
}
export function Kpi({ rotulo, valor, unidade, detalhe, outros = [], variacao, marcado }: KpiProps) {
  const sentido = variacao === undefined ? undefined : sentidoDe(variacao.valor);
  return (
    <Card espaco="compacto" realce={marcado === undefined ? "nenhum" : "ativo"}>
      <Texto tom="secundario" tamanho="pequeno">
        {rotulo}
      </Texto>
      <div className="flex flex-wrap items-baseline gap-x-2">
        <Texto data-kpi tamanho="destaque" peso="negrito">
          {valor}
        </Texto>
        {unidade !== undefined && (
          <Texto como="span" tamanho="pequeno" tom="secundario">
            {unidade}
          </Texto>
        )}
      </div>
      {variacao !== undefined && sentido !== undefined && (
        <div data-direcao={sentido} className="flex items-center gap-1.5">
          <Texto
            como="span"
            tamanho="pequeno"
            peso="seminegrito"
            tom={TOM[sentido]}
            aria-hidden="true"
          >
            {SETA[sentido]}
          </Texto>
          <span className="sr-only">{variacao.palavra ?? PALAVRA[sentido]}</span>
          <Texto
            como="span"
            tamanho="pequeno"
            peso="seminegrito"
            tom={TOM[sentido]}
            numerico
          >
            {variacao.texto}
          </Texto>
          <Texto como="span" tamanho="pequeno" tom="secundario">
            {variacao.contexto}
          </Texto>
        </div>
      )}
      {marcado !== undefined && (
        <Texto tamanho="pequeno" tom="secundario">
          {marcado}
        </Texto>
      )}
      {[...(detalhe === undefined ? [] : [detalhe]), ...outros].map((linha) => (
        <Texto key={linha.rotulo} tom="secundario" tamanho="pequeno">
          {linha.rotulo}: <span className="num">{linha.valor}</span>
        </Texto>
      ))}
    </Card>
  );
}
