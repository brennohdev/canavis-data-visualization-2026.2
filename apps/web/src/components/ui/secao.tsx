import type { ReactNode } from "react";
export interface SecaoProps {
  rotulo: string;
  children: ReactNode;
}
export function Secao({ rotulo, children }: SecaoProps) {
  return (
    <section aria-label={rotulo} className="space-y-4">
      <p
        aria-hidden="true"
        className="flex items-center gap-3 text-sm font-semibold tracking-wide text-texto-secundario uppercase"
      >
        {rotulo}
        <span className="h-px flex-1 bg-borda-suave" />
      </p>
      {children}
    </section>
  );
}
