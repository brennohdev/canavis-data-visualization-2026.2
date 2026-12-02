import type { ComponentProps } from "react";

export type PaginaProps = Omit<ComponentProps<"main">, "className" | "style">;

export function Pagina(props: PaginaProps) {
  return (
    <main
      id="conteudo"
      className="mx-auto grid w-full max-w-conteudo flex-1 grid-cols-[minmax(0,1fr)] content-start gap-8 px-6 pt-10 pb-16"
      {...props}
    />
  );
}
