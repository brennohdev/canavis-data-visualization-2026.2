import { Outlet, useRouterState } from "@tanstack/react-router";
import { AvisoAjuste } from "@/components/dados/aviso-ajuste";
import { BarraFiltros } from "@/components/dados/barra-filtros";
import { CabecalhoSite } from "@/components/dados/cabecalho-site";
import { RodapeSite } from "@/components/dados/rodape-site";
import { Casca } from "@/components/ui/casca";
import { SeloCenario } from "@/components/dados/selo-cenario";
import { avisosDeBusca } from "@/lib/busca-url";
import {
  useAtualizarBusca,
  useBuscaAtual,
  useNaoEncontrada,
  useRotaAtual,
} from "@/lib/navegacao";

export function Raiz() {
  const rota = useRotaAtual();
  const naoEncontrada = useNaoEncontrada();
  const busca = useBuscaAtual();
  const atualizar = useAtualizarBusca();
  const bruto = useRouterState({ select: (s) => s.location.searchStr });
  const emCenario =
    busca.meta !== undefined || busca.cambio !== undefined || busca.ice !== undefined;
  return (
    <Casca cabecalho={<CabecalhoSite>{!naoEncontrada && <BarraFiltros />}</CabecalhoSite>} rodape={<RodapeSite />}>
      <AvisoAjuste avisos={avisosDeBusca(bruto, rota)} />
      {emCenario && (
        <SeloCenario
          meta={busca.meta}
          cambio={busca.cambio}
          ice={busca.ice}
          onVoltar={() =>
            atualizar((atual) => ({
              ...atual,
              meta: undefined,
              cambio: undefined,
              ice: undefined,
            }))
          }
        />
      )}
      <Outlet />
    </Casca>
  );
}
