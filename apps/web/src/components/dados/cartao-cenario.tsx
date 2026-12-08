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
        <Texto como="span" tamanho="herdado" peso="seminegrito" tom="marca">
          {etiqueta}
        </Texto>{" "}
        · {rotulo}
      </Titulo>
      <Texto data-valor tamanho="destaque" peso="negrito" numerico>
        {valor}
      </Texto>
      {detalhes.map((linha) => (
        <Texto key={linha.rotulo} tom="secundario" tamanho="pequeno">
          {linha.rotulo}: <span className="num">{linha.valor}</span>
        </Texto>
      ))}
      <Texto tamanho="pequeno">{leitura.texto}</Texto>
      {leitura.limitacoes.length > 0 && (
        <ul className="list-disc space-y-1 pl-5">
          {leitura.limitacoes.map((nota) => (
            <Texto como="li" key={nota} tamanho="pequeno" tom="secundario">
              {nota}
            </Texto>
          ))}
        </ul>
      )}
    </Card>
  );
}
