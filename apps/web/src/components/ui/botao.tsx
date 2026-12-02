import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

const botao = cva("rounded-(--radius-card) px-3 py-2 text-sm font-semibold", {
  variants: {
    variante: {
      primario: "bg-marca text-superficie",
      secundario: "border border-eixo bg-superficie text-texto",
      discreto: "text-marca underline",
    },
  },
  defaultVariants: { variante: "secundario" },
});

export type BotaoProps = Omit<ComponentProps<"button">, "className" | "style"> &
  VariantProps<typeof botao>;

export function Botao({ variante, type = "button", ...props }: BotaoProps) {
  return <button type={type} className={botao({ variante })} {...props} />;
}
