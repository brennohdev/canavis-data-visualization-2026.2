import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

const grade = cva("grid gap-5", {
  variants: {
    colunas: {
      indicadores: "grid-cols-2 lg:grid-cols-4",
      pares: "grid-cols-1 xl:grid-cols-2",
      cenarios: "grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))]",
      fichas: "grid-cols-[repeat(auto-fit,minmax(min(100%,28rem),1fr))] items-stretch",
      "fichas-longas": "grid-cols-1",
      principal: "grid-cols-1 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]",
    },
  },
  defaultVariants: { colunas: "pares" },
});

export type GradeProps = Omit<ComponentProps<"div">, "className" | "style"> &
  VariantProps<typeof grade>;

export function Grade({ colunas, ...props }: GradeProps) {
  return <div className={grade({ colunas })} {...props} />;
}
