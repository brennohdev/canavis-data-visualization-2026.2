import type { ReactNode } from "react";
export interface ListaDescricaoProps {
  itens: readonly { rotulo: string; valor: ReactNode }[];
}
export function ListaDescricao({ itens }: ListaDescricaoProps) {
  return (
    <dl className="grid grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:gap-y-2">
      {itens.map((item) => (
        <div key={item.rotulo} className="contents">
          <dt className="font-semibold text-texto-secundario">{item.rotulo}</dt>
          <dd className="mb-2 sm:mb-0">{item.valor}</dd>
        </div>
      ))}
    </dl>
  );
}
