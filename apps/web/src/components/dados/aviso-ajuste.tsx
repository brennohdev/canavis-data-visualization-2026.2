import { Faixa } from "@/components/ui/faixa";
import { Texto } from "@/components/ui/texto";
import type { AvisoBusca } from "@/lib/busca-url";

export interface AvisoAjusteProps {
  avisos: readonly AvisoBusca[];
}

export function AvisoAjuste({ avisos }: AvisoAjusteProps) {
  if (avisos.length === 0) return null;
  return (
    <Faixa role="status">
      {avisos.map((aviso) => (
        <Texto key={aviso.parametro} tom="secundario" tamanho="pequeno">
          Ajustamos o parâmetro {aviso.rotulo} para o padrão ({aviso.padrao}).
        </Texto>
      ))}
    </Faixa>
  );
}
