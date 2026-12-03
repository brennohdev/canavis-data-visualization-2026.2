import { useState, type ReactNode } from "react";

export interface VerMaisProps {
  titulo: string;
  descricao?: string;
  aoAbrir?: () => void;
  children: ReactNode;
}

export function VerMais({ titulo, descricao, aoAbrir, children }: VerMaisProps) {
  const [jaAberto, setJaAberto] = useState(false);
  return (
    <details
      className="group rounded-painel border border-borda-suave bg-superficie shadow-painel"
      onToggle={(evento) => {
        if (!evento.currentTarget.open) return;
        setJaAberto(true);
        aoAbrir?.();
      }}
    >
      <summary className="cursor-pointer rounded-painel p-5 font-semibold text-marca">
        {titulo}
        {descricao !== undefined && (
          <span className="mt-0.5 block text-sm font-normal text-texto-secundario">
            {descricao}
          </span>
        )}
      </summary>
      {jaAberto && <div className="space-y-5 px-6 pt-1 pb-6">{children}</div>}
    </details>
  );
}
