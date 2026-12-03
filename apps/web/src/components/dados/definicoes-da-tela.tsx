import { Card } from "@/components/ui/card";
import { ListaFila } from "@/components/ui/fila";
import { LinkTexto } from "@/components/ui/link-texto";
import { Titulo } from "@/components/ui/titulo";
import type { Rota } from "@/lib/busca";
import {
  ANCORA_DA_METODOLOGIA,
  INDICADORES_POR_ROTA,
  NOME_DO_INDICADOR,
  type IdIndicador,
} from "@/lib/definicoes";
export interface DefinicoesDaTelaProps {
  rota: Rota;
}
export function DefinicoesDaTela({ rota }: DefinicoesDaTelaProps) {
  const indicadores: readonly IdIndicador[] = INDICADORES_POR_ROTA[rota];
  const itens = [
    ...indicadores.map((id) => ({
      id,
      conteudo: (
        <LinkTexto to="/metodologia" hash={id} tamanho="pequeno" data-definicao={id}>
          {NOME_DO_INDICADOR[id]}
        </LinkTexto>
      ),
    })),
    {
      id: ANCORA_DA_METODOLOGIA.fontes,
      conteudo: (
        <LinkTexto to="/metodologia" hash={ANCORA_DA_METODOLOGIA.fontes} tamanho="pequeno">
          Fontes e licenças
        </LinkTexto>
      ),
    },
    {
      id: ANCORA_DA_METODOLOGIA.limitacoes,
      conteudo: (
        <LinkTexto to="/metodologia" hash={ANCORA_DA_METODOLOGIA.limitacoes} tamanho="pequeno">
          Limitações
        </LinkTexto>
      ),
    },
  ];
  return (
    <Card espaco="compacto" aria-label="Definições dos indicadores desta tela" role="region">
      <Titulo nivel={2}>Definições dos indicadores desta tela</Titulo>
      <ListaFila rotulo="Links para a metodologia" itens={itens} />
    </Card>
  );
}
