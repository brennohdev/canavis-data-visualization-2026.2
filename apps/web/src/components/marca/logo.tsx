import { cva, type VariantProps } from "class-variance-authority";

const segmentos = [
  { d: "M3 24.5A3 3 0 0 1 9 24.5V28.5A3 3 0 0 1 3 28.5Z", destaque: false },
  { d: "M13 14.5A3 3 0 0 1 19 14.5V20.6H13Z", destaque: false },
  { d: "M13 22.4H19V28.5A3 3 0 0 1 13 28.5Z", destaque: false },
  { d: "M23 3.5A3 3 0 0 1 29 3.5V10.6H23Z", destaque: true },
  { d: "M23 12.4H29V20.6H23Z", destaque: false },
  { d: "M23 22.4H29V28.5A3 3 0 0 1 23 28.5Z", destaque: false },
] as const;

const conjunto = cva("inline-flex items-center", {
  variants: {
    tamanho: {
      pequeno: "gap-2",
      medio: "gap-2.5",
      grande: "gap-3",
    },
  },
  defaultVariants: { tamanho: "medio" },
});

const simbolo = cva("shrink-0", {
  variants: {
    tamanho: {
      pequeno: "size-6",
      medio: "size-9",
      grande: "size-14",
    },
  },
  defaultVariants: { tamanho: "medio" },
});

const palavra = cva("font-bold leading-none tracking-tight", {
  variants: {
    tamanho: {
      pequeno: "text-lg",
      medio: "text-2xl",
      grande: "text-4xl",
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
    <svg
      viewBox="0 0 32 32"
      className={simbolo({ tamanho })}
      role={titulo ? "img" : undefined}
      aria-label={titulo ? "CanaVis" : undefined}
      aria-hidden={titulo ? undefined : true}
      focusable="false"
    >
      {segmentos.map((segmento) => (
        <path
          key={segmento.d}
          d={segmento.d}
          fill={
            segmento.destaque
              ? "var(--color-laranja-marca)"
              : "var(--color-marca)"
          }
        />
      ))}
    </svg>
  );
}

export interface LogoProps {
  variante?: "completa" | "simbolo";
  tamanho?: Tamanho;
}

export function Logo({ variante = "completa", tamanho }: LogoProps) {
  if (variante === "simbolo")
    return <SimboloCanaVis tamanho={tamanho} titulo />;
  return (
    <span className={conjunto({ tamanho })}>
      <SimboloCanaVis tamanho={tamanho} />
      <span className={palavra({ tamanho })}>
        <span className="text-marca">Cana</span>
        <span className="text-laranja-marca">Vis</span>
      </span>
    </span>
  );
}
