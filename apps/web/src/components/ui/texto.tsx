import { cva, type VariantProps } from "class-variance-authority";
import { createElement, type HTMLAttributes } from "react";
const texto = cva("", {
  variants: {
    tom: {
      padrao: "text-texto",
      secundario: "text-texto-secundario",
      erro: "text-abaixo-texto",
      marca: "text-marca",
      neutro: "text-neutro-dado-texto",
    },
    tamanho: {
      herdado: "",
      base: "text-base leading-normal",
      pequeno: "text-sm leading-normal",
      leitura: "text-lg leading-relaxed",
      destaque: "text-destaque leading-none tracking-tight",
    },
    peso: {
      herdado: "",
      normal: "font-normal",
      medio: "font-medium",
      seminegrito: "font-semibold",
      negrito: "font-bold",
    },
    numerico: {
      true: "num",
      false: "",
    },
    interativo: {
      true: "cursor-pointer",
      false: "",
    },
  },
  defaultVariants: {
    tom: "padrao",
    tamanho: "base",
    peso: "normal",
    numerico: false,
    interativo: false,
  },
});
type ElementoTexto = "p" | "span" | "li" | "div" | "summary" | "dt" | "dd" | "caption";
export type TextoProps = Omit<HTMLAttributes<HTMLElement>, "className" | "style"> &
  VariantProps<typeof texto> & {
    como?: ElementoTexto;
  };
export function Texto({
  como: Elemento = "p",
  tom,
  tamanho,
  peso,
  numerico,
  interativo,
  ...props
}: TextoProps) {
  return createElement(Elemento, {
    className: texto({ tom, tamanho, peso, numerico, interativo }),
    ...props,
  });
}
