import { cva, type VariantProps } from "class-variance-authority";

const carregando = cva("flex items-center gap-3 text-sm text-texto-secundario", {
  variants: {
    altura: {
      linha: "",
      grafico: "min-h-64 justify-center rounded-controle bg-creme",
    },
  },
  defaultVariants: { altura: "linha" },
});

export function Carregando({ altura }: VariantProps<typeof carregando>) {
  return (
    <div role="status" aria-busy="true" className={carregando({ altura })}>
      <span
        aria-hidden="true"
        className="size-3 animate-pulse rounded-full bg-marca"
      />
      Carregando dados…
    </div>
  );
}

export function ErroCarga({ mensagem }: { mensagem?: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-controle border border-dashed border-abaixo-texto bg-superficie p-3 text-sm text-abaixo-texto"
    >
      <span aria-hidden="true">▲</span>
      <p>{mensagem ?? "Não foi possível carregar estes dados."}</p>
    </div>
  );
}
