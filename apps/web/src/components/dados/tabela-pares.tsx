import type { ReactNode } from "react";
import { Texto } from "@/components/ui/texto";
export interface LinhaPar {
  id: string;
  nome: ReactNode;
  grupo: string;
  valor: string;
  destaque?: boolean;
}
export interface TabelaParesProps {
  legenda: string;
  colunaValor: string;
  linhas: readonly LinhaPar[];
}
export function TabelaPares({ legenda, colunaValor, linhas }: TabelaParesProps) {
  return (
    <div className="max-h-[34rem] overflow-auto rounded-controle border border-borda-suave">
      <table className="w-full text-left">
        <caption className="px-3 py-2 text-left">
          <Texto como="span" tamanho="pequeno" tom="secundario">
            {legenda}
          </Texto>
        </caption>
        <thead className="sticky top-0 bg-creme-funda">
          <tr>
            <th scope="col" className="px-3 py-2">
              <Texto como="span" tamanho="pequeno" peso="seminegrito">
                UF
              </Texto>
            </th>
            <th scope="col" className="px-3 py-2">
              <Texto como="span" tamanho="pequeno" peso="seminegrito">
                Porte
              </Texto>
            </th>
            <th scope="col" className="px-3 py-2 text-right">
              <Texto como="span" tamanho="pequeno" peso="seminegrito">
                {colunaValor}
              </Texto>
            </th>
          </tr>
        </thead>
        <tbody>
          {linhas.map((linha) => (
            <tr
              key={linha.id}
              aria-current={linha.destaque === true ? "true" : undefined}
              className={`border-t border-borda-suave ${linha.destaque === true ? "bg-marca-clara" : ""}`}
            >
              <th scope="row" className="px-3 py-1.5">
                <Texto
                  como="span"
                  tamanho="pequeno"
                  peso={linha.destaque === true ? "seminegrito" : "normal"}
                >
                  {linha.nome}
                  {linha.destaque === true && <span className="sr-only"> (em foco)</span>}
                </Texto>
              </th>
              <td className="px-3 py-1.5">
                <Texto
                  como="span"
                  tamanho="pequeno"
                  peso={linha.destaque === true ? "seminegrito" : "normal"}
                  tom="secundario"
                >
                  {linha.grupo}
                </Texto>
              </td>
              <td className="px-3 py-1.5 text-right">
                <Texto
                  como="span"
                  tamanho="pequeno"
                  peso={linha.destaque === true ? "seminegrito" : "normal"}
                  numerico
                >
                  {linha.valor}
                </Texto>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
