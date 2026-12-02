import type { ComponentProps, ReactNode } from "react";

export type TabelaEquivalenteProps = Omit<
  ComponentProps<"table">,
  "className" | "style" | "children"
> & {
  legenda: string;
  colunas: readonly string[];
  linhas: readonly (readonly ReactNode[])[];
};

export function TabelaEquivalente({ legenda, colunas, linhas, ...props }: TabelaEquivalenteProps) {
  return (
    <table className="w-full text-left text-sm" {...props}>
      <caption className="px-3 py-2 text-left text-texto-secundario">{legenda}</caption>
      <thead className="sticky top-0 bg-creme-funda">
        <tr>
          {colunas.map((coluna, indice) => (
            <th
              key={coluna}
              scope="col"
              className={`px-3 py-2 font-semibold ${indice === 0 ? "" : "text-right"}`}
            >
              {coluna}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {linhas.map((linha, posicao) => (
          <tr key={posicao} className="border-t border-borda-suave">
            {linha.map((celula, indice) =>
              indice === 0 ? (
                <th key={colunas[0]} scope="row" className="px-3 py-1.5 font-normal">
                  {celula}
                </th>
              ) : (
                <td key={colunas[indice]} className="px-3 py-1.5 text-right">
                  {celula}
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
