import type { ComponentProps, ReactNode } from "react";
export type FilaProps = Omit<ComponentProps<"div">, "className" | "style">;
export function Fila(props: FilaProps) {
  return <div className="flex flex-wrap items-center gap-3" {...props} />;
}
export interface ListaFilaProps {
  rotulo: string;
  itens: readonly { id: string; conteudo: ReactNode }[];
}
export function ListaFila({ rotulo, itens }: ListaFilaProps) {
  return (
    <ul aria-label={rotulo} className="flex flex-wrap gap-x-5 gap-y-2">
      {itens.map((item) => (
        <li key={item.id}>{item.conteudo}</li>
      ))}
    </ul>
  );
}
