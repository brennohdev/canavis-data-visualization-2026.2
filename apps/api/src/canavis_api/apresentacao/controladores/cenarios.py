from typing import Annotated
from fastapi import Query
from canavis_api.aplicacao.simular_cenarios import SimularCenarios
from canavis_api.apresentacao.controladores.base import ControladorBase
from canavis_api.apresentacao.controladores.indicadores import PADRAO_UF, Ano
from canavis_api.apresentacao.esquemas import ErroResposta, SimulacaoResposta
from canavis_api.dominio.insights import Referencia

Parametro = Annotated[float | None, Query(allow_inf_nan=False)]


class CenariosControlador(ControladorBase):
    def __init__(self, simular: SimularCenarios) -> None:
        self._simular = simular
        super().__init__()

    def _registrar_rotas(self) -> None:
        self.router.add_api_route(
            "/cenarios/simular",
            self.simular,
            methods=["GET"],
            response_model=SimulacaoResposta,
            responses={codigo: {"model": ErroResposta} for codigo in (404, 422, 503)},
        )

    def simular(
        self,
        uf: Annotated[str, Query(pattern=PADRAO_UF)] = "PB",
        ano: Ano = None,
        ref: Referencia = "grupo",
        meta: Parametro = None,
        cambio: Parametro = None,
        ice: Parametro = None,
    ) -> SimulacaoResposta:
        simulacao = self._simular.executar(uf, ano, ref, meta, cambio, ice)
        return SimulacaoResposta.model_validate(simulacao, from_attributes=True)
