import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps, ReactNode } from "react";
const lista = cva("", {
  variants: {
    direcao: {
      linha: "flex flex-wrap gap-x-5 gap-y-2",
      coluna: "flex flex-col gap-2",
    },
  },
  defaultVariants: { direcao: "linha" },
});
export type FilaProps = Omit<ComponentProps<"div">, "className" | "style">;
export function Fila(props: FilaProps) {
  return <div className="flex flex-wrap items-center gap-3" {...props} />;
}
export interface ListaFilaProps extends VariantProps<typeof lista> {
  rotulo: string;
  itens: readonly { id: string; conteudo: ReactNode }[];
}
export function ListaFila({ rotulo, itens, direcao }: ListaFilaProps) {
  return (
    <ul aria-label={rotulo} className={lista({ direcao })}>
      {itens.map((item) => (
        <li key={item.id}>{item.conteudo}</li>
      ))}
    </ul>
  );
}
