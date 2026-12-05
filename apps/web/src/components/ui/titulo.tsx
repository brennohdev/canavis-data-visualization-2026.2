import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

const titulo = cva("font-semibold", {
  variants: {
    nivel: {
      1: "text-titulo leading-tight font-bold tracking-tight text-balance text-texto",
      2: "text-sm leading-snug text-texto-secundario",
      3: "text-lg leading-snug text-balance text-texto",
    },
  },
  defaultVariants: { nivel: 1 },
});

export type TituloProps = Omit<ComponentProps<"h1">, "className" | "style"> &
  Required<VariantProps<typeof titulo>>;

export function Titulo({ nivel, children, ...props }: TituloProps) {
  const Elemento = nivel === 1 ? "h1" : nivel === 2 ? "h2" : "h3";
  return (
    <Elemento className={titulo({ nivel })} {...props}>
      {children}
    </Elemento>
  );
}
