from typing import Annotated

from fastapi import Query

from canavis_api.aplicacao.consultar_malha import ConsultarMalha
from canavis_api.apresentacao.controladores.base import ControladorBase
from canavis_api.apresentacao.esquemas import ErroResposta, MalhaResposta
from canavis_api.dominio.indicadores import Nivel


class MalhasControlador(ControladorBase):
    def __init__(self, consultar: ConsultarMalha) -> None:
        self._consultar = consultar
        super().__init__()

    def _registrar_rotas(self) -> None:
        self.router.add_api_route(
            "/territorios/malha",
            self.malha,
            methods=["GET"],
            response_model=MalhaResposta,
            responses={422: {"model": ErroResposta}, 503: {"model": ErroResposta}},
        )

    def malha(
        self,
        nivel: Annotated[Nivel, Query()],
        uf: Annotated[str | None, Query(pattern=r"^[A-Za-z]{2}$")] = None,
    ) -> MalhaResposta:
        malha = self._consultar.executar(nivel, uf)
        return MalhaResposta.model_validate(malha, from_attributes=True)
