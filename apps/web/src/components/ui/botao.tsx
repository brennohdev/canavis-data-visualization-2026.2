import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

const botao = cva(
  "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-controle px-4 text-sm font-semibold transition-colors",
  {
    variants: {
      variante: {
        primario: "bg-marca text-superficie hover:bg-rampa-6",
        secundario:
          "border border-eixo bg-superficie text-texto hover:border-marca hover:text-marca",
        discreto: "h-auto px-1 text-marca underline hover:text-rampa-6",
      },
    },
    defaultVariants: { variante: "secundario" },
  },
);

export type BotaoProps = Omit<ComponentProps<"button">, "className" | "style"> &
  VariantProps<typeof botao>;

export function Botao({ variante, type = "button", ...props }: BotaoProps) {
  return <button type={type} className={botao({ variante })} {...props} />;
}
