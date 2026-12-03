import {
  createRootRoute,
  createRoute,
  createRouter,
  type RouterHistory,
} from "@tanstack/react-router";
import { ErroGlobal, PaginaNaoEncontrada } from "@/components/dados/pagina-erro";
import { ANO_PADRAO, validarBusca, type BuscaBruta, type BuscaDaRota, type Rota } from "@/lib/busca";
import { parseBusca, stringifyBuscaCanonica } from "@/lib/busca-url";
import { Raiz } from "@/routes/raiz";
import { TelaCenarios } from "@/routes/cenarios";
import { TelaInicio } from "@/routes/index";
import { TelaMercado } from "@/routes/mercado";
import { TelaMetodologia } from "@/routes/metodologia";
import { TelaMicrorregiao } from "@/routes/microrregiao";
import { TelaMunicipio } from "@/routes/municipio";
import { TelaMunicipios } from "@/routes/municipios";
import { TelaPrioridades } from "@/routes/prioridades";
import { TelaUF } from "@/routes/uf";
const raiz = createRootRoute({ component: Raiz });
function buscaDa<R extends Rota>(rota: R) {
  return (bruto: BuscaBruta): Partial<BuscaDaRota<R>> => validarBusca(rota, bruto);
}
const panorama = createRoute({
  getParentRoute: () => raiz,
  path: "/",
  validateSearch: buscaDa("panorama"),
  component: function RotaPanorama() {
    const { ano, ref } = panorama.useSearch();
    return <TelaInicio ano={ano ?? ANO_PADRAO} referencia={ref ?? "grupo"} />;
  },
});
const uf = createRoute({
  getParentRoute: () => raiz,
  path: "/uf/$sigla",
  validateSearch: buscaDa("uf"),
  component: function RotaUF() {
    const { sigla } = uf.useParams();
    const { ano, meta } = uf.useSearch();
    return <TelaUF sigla={sigla.toUpperCase()} ano={ano ?? ANO_PADRAO} meta={meta} />;
  },
});
const microrregiao = createRoute({
  getParentRoute: () => raiz,
  path: "/microrregiao/$cod",
  validateSearch: buscaDa("microrregiao"),
  component: function RotaMicrorregiao() {
    const { cod } = microrregiao.useParams();
    const { ano, ref } = microrregiao.useSearch();
    return <TelaMicrorregiao cod={cod} ano={ano ?? ANO_PADRAO} referencia={ref ?? "grupo"} />;
  },
});
const municipios = createRoute({
  getParentRoute: () => raiz,
  path: "/municipios",
  validateSearch: buscaDa("municipios"),
  component: function RotaMunicipios() {
    const { ano, ordem, area_min, pagina } = municipios.useSearch();
    return (
      <TelaMunicipios
        ano={ano ?? ANO_PADRAO}
        ordem={ordem ?? "area"}
        areaMin={area_min ?? 0}
        pagina={pagina ?? 1}
      />
    );
  },
});
const municipio = createRoute({
  getParentRoute: () => raiz,
  path: "/municipio/$cod",
  validateSearch: buscaDa("municipio"),
  component: function RotaMunicipio() {
    const { cod } = municipio.useParams();
    const { ano, ref } = municipio.useSearch();
    return <TelaMunicipio cod={cod} ano={ano ?? ANO_PADRAO} referencia={ref ?? "grupo"} />;
  },
});
const cenarios = createRoute({
  getParentRoute: () => raiz,
  path: "/cenarios",
  validateSearch: buscaDa("cenarios"),
  component: TelaCenarios,
});
const mercado = createRoute({
  getParentRoute: () => raiz,
  path: "/mercado",
  validateSearch: buscaDa("mercado"),
  component: TelaMercado,
});
const prioridades = createRoute({
  getParentRoute: () => raiz,
  path: "/prioridades",
  validateSearch: buscaDa("prioridades"),
  component: TelaPrioridades,
});
const metodologia = createRoute({
  getParentRoute: () => raiz,
  path: "/metodologia",
  validateSearch: buscaDa("metodologia"),
  component: TelaMetodologia,
});
const arvoreDeRotas = raiz.addChildren([
  panorama,
  uf,
  microrregiao,
  municipios,
  municipio,
  cenarios,
  mercado,
  prioridades,
  metodologia,
]);
export function criarRouter(history?: RouterHistory) {
  return createRouter({
    routeTree: arvoreDeRotas,
    history,
    defaultNotFoundComponent: PaginaNaoEncontrada,
    defaultErrorComponent: ErroGlobal,
    parseSearch: parseBusca,
    stringifySearch: stringifyBuscaCanonica,
  });
}
declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof criarRouter>;
  }
}
