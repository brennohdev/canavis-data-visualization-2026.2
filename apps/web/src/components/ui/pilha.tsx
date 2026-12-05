import type { ComponentProps } from "react";

export type PilhaProps = Omit<ComponentProps<"div">, "className" | "style">;

export function Pilha(props: PilhaProps) {
  return <div className="flex min-w-0 flex-col gap-5" {...props} />;
}
