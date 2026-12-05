import type { ItemLeitura } from "@/components/dados/painel-leitura";
import { Card } from "@/components/ui/card";
import { Texto } from "@/components/ui/texto";
import { Titulo } from "@/components/ui/titulo";
export interface CartaoCenarioProps {
  etiqueta: string;
  rotulo: string;
  valor: string;
  ativo?: boolean;
  detalhes: readonly { rotulo: string; valor: string }[];
  leitura: ItemLeitura;
}
export function CartaoCenario({
  etiqueta,
  rotulo,
  valor,
  ativo = false,
  detalhes,
  leitura,
}: CartaoCenarioProps) {
  return (
    <Card realce={ativo ? "ativo" : "nenhum"} data-cartao={ativo ? "ativo" : "comparado"}>
      <Titulo nivel={2}>
        <span className="font-semibold text-marca">{etiqueta}</span> · {rotulo}
      </Titulo>
      <p data-valor className="text-destaque leading-none font-bold tracking-tight">
        {valor}
      </p>
      {detalhes.map((linha) => (
        <Texto key={linha.rotulo} tom="secundario" tamanho="pequeno">
          {linha.rotulo}: <span className="num">{linha.valor}</span>
        </Texto>
      ))}
      <Texto tamanho="pequeno">{leitura.texto}</Texto>
      {leitura.limitacoes.length > 0 && (
        <ul className="list-disc space-y-1 pl-5 text-sm text-texto-secundario">
          {leitura.limitacoes.map((nota) => (
            <li key={nota}>{nota}</li>
          ))}
        </ul>
      )}
    </Card>
  );
}
