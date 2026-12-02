import type { ReactNode } from "react";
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
      <table className="w-full text-left text-sm">
        <caption className="px-3 py-2 text-left text-texto-secundario">{legenda}</caption>
        <thead className="sticky top-0 bg-creme-funda">
          <tr>
            <th scope="col" className="px-3 py-2 font-semibold">
              UF
            </th>
            <th scope="col" className="px-3 py-2 font-semibold">
              Grupo de escala
            </th>
            <th scope="col" className="px-3 py-2 text-right font-semibold">
              {colunaValor}
            </th>
          </tr>
        </thead>
        <tbody>
          {linhas.map((linha) => (
            <tr
              key={linha.id}
              aria-current={linha.destaque === true ? "true" : undefined}
              className={`border-t border-borda-suave ${linha.destaque === true ? "bg-marca-clara font-semibold" : ""}`}
            >
              <th scope="row" className="px-3 py-1.5 font-normal">
                {linha.nome}
                {linha.destaque === true && <span className="sr-only"> (em foco)</span>}
              </th>
              <td className="px-3 py-1.5 text-texto-secundario">{linha.grupo}</td>
              <td className="num px-3 py-1.5 text-right">{linha.valor}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
