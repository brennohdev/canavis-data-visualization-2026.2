import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

const card = cva(
  "rounded-painel border border-borda-suave bg-superficie shadow-painel",
  {
    variants: {
      espaco: {
        padrao: "space-y-3 p-6",
        compacto: "space-y-2 p-5",
      },
      realce: {
        nenhum: "",
        ativo: "border-marca ring-2 ring-marca",
      },
    },
    defaultVariants: { espaco: "padrao", realce: "nenhum" },
  },
);

export type CardProps = Omit<ComponentProps<"div">, "className" | "style"> &
  VariantProps<typeof card>;

export function Card({ espaco, realce, ...props }: CardProps) {
  return <div className={card({ espaco, realce })} {...props} />;
}
