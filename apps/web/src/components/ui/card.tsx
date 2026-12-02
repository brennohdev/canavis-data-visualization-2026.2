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
    },
    defaultVariants: { espaco: "padrao" },
  },
);

export type CardProps = Omit<ComponentProps<"div">, "className" | "style"> &
  VariantProps<typeof card>;

export function Card({ espaco, ...props }: CardProps) {
  return <div className={card({ espaco })} {...props} />;
}
