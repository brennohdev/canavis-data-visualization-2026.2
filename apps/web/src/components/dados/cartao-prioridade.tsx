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
        <Texto como="span" tamanho="herdado" peso="seminegrito" tom="marca">
          Caso {posicao}
        </Texto>{" "}
        · {titulo}
      </Titulo>
      <Texto>{leitura.texto}</Texto>
      {leitura.limitacoes.length > 0 && (
        <ul className="list-disc space-y-1 pl-5">
          {leitura.limitacoes.map((nota) => (
            <Texto como="li" key={nota} tamanho="pequeno" tom="secundario">
              {nota}
            </Texto>
          ))}
        </ul>
      )}
      <Texto tamanho="pequeno" tom="secundario">
        <Texto como="span" tamanho="herdado" peso="seminegrito" tom="padrao">
          Ação sugerida:
        </Texto>{" "}
        {children}
      </Texto>
      <PorQueVejoIsto itens={[leitura]} />
    </Card>
  );
}
