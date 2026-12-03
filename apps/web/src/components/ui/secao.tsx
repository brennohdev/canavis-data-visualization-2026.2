import type { ReactNode } from "react";
import { Titulo } from "@/components/ui/titulo";
export interface SecaoProps {
  rotulo: string;
  id?: string;
  comoTitulo?: boolean;
  subsecao?: boolean;
  children: ReactNode;
}
const ROTULO =
  "flex items-center gap-3 text-sm font-semibold tracking-wide text-texto-secundario uppercase";
export function Secao({
  rotulo,
  id,
  comoTitulo = false,
  subsecao = false,
  children,
}: SecaoProps) {
  const idTitulo = id === undefined ? undefined : `${id}-titulo`;
  if (subsecao) {
    return (
      <section id={id} aria-labelledby={idTitulo} className="scroll-mt-6 space-y-3">
        <Titulo nivel={3} id={idTitulo}>
          {rotulo}
        </Titulo>
        {children}
      </section>
    );
  }
  return (
    <section
      id={id}
      aria-label={comoTitulo ? undefined : rotulo}
      aria-labelledby={comoTitulo ? idTitulo : undefined}
      className="scroll-mt-6 space-y-4"
    >
      {comoTitulo ? (
        <h2 id={idTitulo} className={ROTULO}>
          {rotulo}
          <span aria-hidden="true" className="h-px flex-1 bg-borda-suave" />
        </h2>
      ) : (
        <p aria-hidden="true" className={ROTULO}>
          {rotulo}
          <span className="h-px flex-1 bg-borda-suave" />
        </p>
      )}
      {children}
    </section>
  );
}
