import { createLink } from "@tanstack/react-router";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

const linkTexto = cva("", {
  variants: {
    variante: {
      texto: "text-marca underline underline-offset-2 hover:text-rampa-6",
      navegacao:
        "rounded-controle px-3 py-2 text-sm font-semibold text-texto-secundario transition-colors hover:bg-marca-clara hover:text-marca aria-[current=page]:bg-marca-clara aria-[current=page]:text-marca aria-[current=page]:shadow-[inset_0_-3px_0_var(--color-marca)]",
      marca: "rounded-controle",
      contorno:
        "inline-flex items-center rounded-full border border-marca px-4 py-1.5 text-sm font-semibold text-marca transition-colors hover:bg-marca-clara",
    },
    tamanho: {
      base: "",
      pequeno: "text-sm",
    },
  },
  defaultVariants: { variante: "texto", tamanho: "base" },
});

export type AncoraProps = Omit<ComponentProps<"a">, "className" | "style"> &
  VariantProps<typeof linkTexto> & { atual?: boolean };

function Ancora({ tamanho, variante, atual, children, ...props }: AncoraProps) {
  return (
    <a
      {...props}
      aria-current={atual === true ? "page" : props["aria-current"]}
      className={linkTexto({ tamanho, variante })}
    >
      {children}
    </a>
  );
}

export const LinkTexto = createLink(Ancora);
