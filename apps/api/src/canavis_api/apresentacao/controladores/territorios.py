from typing import Annotated

from fastapi import Query

from canavis_api.aplicacao.consultar_territorios import ConsultarTerritorios
from canavis_api.apresentacao.controladores.base import ControladorBase
from canavis_api.apresentacao.esquemas import ErroResposta, TerritorioResposta, TerritoriosResposta
from canavis_api.dominio.indicadores import Nivel


class TerritoriosControlador(ControladorBase):
    def __init__(self, consultar: ConsultarTerritorios) -> None:
        self._consultar = consultar
        super().__init__()

    def _registrar_rotas(self) -> None:
        self.router.add_api_route(
            "/territorios",
            self.territorios,
            methods=["GET"],
            response_model=TerritoriosResposta,
            responses={422: {"model": ErroResposta}, 503: {"model": ErroResposta}},
        )

    def territorios(
        self,
        nivel: Annotated[Nivel | None, Query()] = None,
        uf: Annotated[str | None, Query(pattern=r"^[A-Za-z]{2}$")] = None,
    ) -> TerritoriosResposta:
        territorios = self._consultar.executar(nivel, uf)
        return TerritoriosResposta(
            territorios=[
                TerritorioResposta.model_validate(t, from_attributes=True) for t in territorios
            ]
        )
