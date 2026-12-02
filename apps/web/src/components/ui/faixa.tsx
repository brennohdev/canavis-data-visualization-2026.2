import type { ComponentProps } from "react";

export type FaixaProps = Omit<ComponentProps<"div">, "className" | "style">;

export function Faixa(props: FaixaProps) {
  return <div className="mx-auto w-full max-w-conteudo px-6 pt-4" {...props} />;
}
