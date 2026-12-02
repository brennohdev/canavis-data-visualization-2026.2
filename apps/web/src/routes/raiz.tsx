import { Outlet, useRouterState } from "@tanstack/react-router";
import { AvisoAjuste } from "@/components/dados/aviso-ajuste";
import { BarraFiltros } from "@/components/dados/barra-filtros";
import { NavegacaoPrincipal } from "@/components/dados/navegacao-principal";
import { SeloCenario } from "@/components/dados/selo-cenario";
import { avisosDeBusca } from "@/lib/busca-url";
import { useAtualizarBusca, useBuscaAtual, useRotaAtual } from "@/lib/navegacao";

export function Raiz() {
  const rota = useRotaAtual();
  const busca = useBuscaAtual();
  const atualizar = useAtualizarBusca();
  const bruto = useRouterState({ select: (s) => s.location.searchStr });
  const emCenario =
    busca.meta !== undefined || busca.cambio !== undefined || busca.ice !== undefined;
  return (
    <>
      <header>
        <NavegacaoPrincipal />
      </header>
      <AvisoAjuste avisos={avisosDeBusca(bruto, rota)} />
      <BarraFiltros />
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
    </>
  );
}
