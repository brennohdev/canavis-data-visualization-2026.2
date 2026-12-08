import { Card } from "@/components/ui/card";
import { Texto } from "@/components/ui/texto";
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
        <Texto
          como="summary"
          tamanho="pequeno"
          peso="seminegrito"
          tom="secundario"
          interativo
        >
          Filtros desta tela
        </Texto>
        {chaves.length === 0 ? (
          <Texto>Sem filtros nesta tela.</Texto>
        ) : (
          <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1">
            {chaves.map((chave) => {
              const valor = busca[chave];
              return (
                <div key={chave} className="contents">
                  <Texto como="dt" tamanho="pequeno" tom="secundario">
                    {ROTULO_FILTRO[chave]}
                  </Texto>
                  <Texto como="dd" tamanho="pequeno" data-chave={chave}>
                    {valor === undefined ? "sem filtro" : textoDoFiltro(chave, valor)}
                  </Texto>
                </div>
              );
            })}
          </dl>
        )}
      </details>
    </Card>
  );
}
