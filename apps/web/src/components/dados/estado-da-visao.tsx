import { Card } from "@/components/ui/card";
import { Titulo } from "@/components/ui/titulo";
import { ESCOPO, type Busca, type ChaveBusca, type Rota } from "@/lib/busca";
import { ROTULO_FILTRO, textoDoFiltro } from "@/lib/rotulos";

export interface EstadoDaVisaoProps {
  rota: Rota;
  busca: Readonly<Partial<Busca>>;
}

export function EstadoDaVisao({ rota, busca }: EstadoDaVisaoProps) {
  const chaves: readonly ChaveBusca[] = ESCOPO[rota];
  return (
    <Card>
      <Titulo nivel={2}>Estado da visão</Titulo>
      {chaves.length === 0 ? (
        <p>Sem filtros nesta tela.</p>
      ) : (
        <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-sm">
          {chaves.map((chave) => {
            const valor = busca[chave];
            return (
              <div key={chave} className="contents">
                <dt className="text-texto-secundario">{ROTULO_FILTRO[chave]}</dt>
                <dd data-chave={chave}>
                  {valor === undefined ? "sem filtro" : textoDoFiltro(chave, valor)}
                </dd>
              </div>
            );
          })}
        </dl>
      )}
    </Card>
  );
}
