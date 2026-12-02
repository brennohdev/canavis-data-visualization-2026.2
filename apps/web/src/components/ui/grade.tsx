import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

const grade = cva("grid gap-5", {
  variants: {
    colunas: {
      indicadores: "grid-cols-2 lg:grid-cols-4",
      pares: "grid-cols-1 xl:grid-cols-2",
    },
  },
  defaultVariants: { colunas: "pares" },
});

export type GradeProps = Omit<ComponentProps<"div">, "className" | "style"> &
  VariantProps<typeof grade>;

export function Grade({ colunas, ...props }: GradeProps) {
  return <div className={grade({ colunas })} {...props} />;
}
