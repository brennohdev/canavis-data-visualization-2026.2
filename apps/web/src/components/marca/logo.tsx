import { cva, type VariantProps } from "class-variance-authority";
const simbolo = cva("block h-auto shrink-0", {
  variants: {
    tamanho: {
      pequeno: "w-6",
      medio: "w-9",
      grande: "w-14",
    },
  },
  defaultVariants: { tamanho: "medio" },
});
const assinatura = cva("block h-auto shrink-0", {
  variants: {
    tamanho: {
      pequeno: "w-24",
      medio: "w-32",
      grande: "w-48",
    },
  },
  defaultVariants: { tamanho: "medio" },
});
type Tamanho = NonNullable<VariantProps<typeof simbolo>["tamanho"]>;
export function SimboloCanaVis({
  tamanho,
  titulo,
}: {
  tamanho?: Tamanho;
  titulo?: boolean;
}) {
  return (
    <img
      src="/marca/cana.svg"
      className={simbolo({ tamanho })}
      role={titulo ? "img" : undefined}
      alt={titulo ? "CanaVis" : ""}
      aria-hidden={titulo ? undefined : true}
    />
  );
}
export interface LogoProps {
  variante?: "completa" | "simbolo";
  tamanho?: Tamanho;
}
export function Logo({ variante = "completa", tamanho }: LogoProps) {
  if (variante === "simbolo") return <SimboloCanaVis tamanho={tamanho} titulo />;
  return (
    <img
      src="/marca/canavis.png"
      className={assinatura({ tamanho })}
      alt="CanaVis"
    />
  );
}
