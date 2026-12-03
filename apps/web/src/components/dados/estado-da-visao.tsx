import { Card } from "@/components/ui/card";
import { ESCOPO, type Busca, type ChaveBusca, type Rota } from "@/lib/busca";
import { ROTULO_FILTRO, textoDoFiltro } from "@/lib/rotulos";

export interface EstadoDaVisaoProps {
  rota: Rota;
  busca: Readonly<Partial<Busca>>;
}

export function EstadoDaVisao({ rota, busca }: EstadoDaVisaoProps) {
  const chaves: readonly ChaveBusca[] = ESCOPO[rota];
  return (
    <Card espaco="compacto">
      <details className="space-y-3">
        <summary className="cursor-pointer text-sm font-semibold text-texto-secundario">
          Filtros desta tela
        </summary>
        {chaves.length === 0 ? (
          <p>Sem filtros nesta tela.</p>
        ) : (
          <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-sm">
            {chaves.map((chave) => {
              const valor = busca[chave];
              return (
                <div key={chave} className="contents">
                  <dt className="text-texto-secundario">
                    {ROTULO_FILTRO[chave]}
                  </dt>
                  <dd data-chave={chave}>
                    {valor === undefined
                      ? "sem filtro"
                      : textoDoFiltro(chave, valor)}
                  </dd>
                </div>
              );
            })}
          </dl>
        )}
      </details>
    </Card>
  );
}
