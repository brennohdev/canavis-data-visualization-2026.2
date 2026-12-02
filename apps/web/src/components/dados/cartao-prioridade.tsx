import type { ReactNode } from "react";
import { PorQueVejoIsto, type ItemLeitura } from "@/components/dados/painel-leitura";
import { Card } from "@/components/ui/card";
import { Texto } from "@/components/ui/texto";
import { Titulo } from "@/components/ui/titulo";
export interface CartaoPrioridadeProps {
  posicao: number;
  titulo: string;
  leitura: ItemLeitura;
  children: ReactNode;
}
export function CartaoPrioridade({ posicao, titulo, leitura, children }: CartaoPrioridadeProps) {
  return (
    <Card data-prioridade={posicao}>
      <Titulo nivel={2}>
        <span className="font-semibold text-marca">Caso {posicao}</span> · {titulo}
      </Titulo>
      <Texto>{leitura.texto}</Texto>
      {leitura.limitacoes.length > 0 && (
        <ul className="list-disc space-y-1 pl-5 text-sm text-texto-secundario">
          {leitura.limitacoes.map((nota) => (
            <li key={nota}>{nota}</li>
          ))}
        </ul>
      )}
      <Texto tamanho="pequeno" tom="secundario">
        <span className="font-semibold text-texto">Ação sugerida:</span> {children}
      </Texto>
      <PorQueVejoIsto itens={[leitura]} />
    </Card>
  );
}
