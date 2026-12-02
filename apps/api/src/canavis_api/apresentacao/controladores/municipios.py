from typing import Annotated
from fastapi import Query
from canavis_api.aplicacao.consultar_municipios import ConsultarMunicipios
from canavis_api.apresentacao.controladores.base import ControladorBase
from canavis_api.apresentacao.esquemas import ErroResposta, MunicipiosResposta
from canavis_api.dominio.indicadores import Ordem, OrdenarMunicipios


class MunicipiosControlador(ControladorBase):
    def __init__(self, consultar: ConsultarMunicipios) -> None:
        self._consultar = consultar
        super().__init__()

    def _registrar_rotas(self) -> None:
        self.router.add_api_route(
            "/municipios",
            self.municipios,
            methods=["GET"],
            response_model=MunicipiosResposta,
            responses={
                404: {"model": ErroResposta},
                422: {"model": ErroResposta},
                503: {"model": ErroResposta},
            },
        )

    def municipios(
        self,
        uf: Annotated[str, Query(pattern=r"^[A-Za-z]{2}$")] = "PB",
        ano: Annotated[int | None, Query(ge=1900, le=2100)] = None,
        ordenar: Annotated[OrdenarMunicipios, Query()] = OrdenarMunicipios.NOME,
        ordem: Annotated[Ordem, Query()] = Ordem.ASC,
        micro: Annotated[str | None, Query(pattern=r"^\d{5}$")] = None,
    ) -> MunicipiosResposta:
        resultado = self._consultar.executar(uf, ano, ordenar, ordem, micro)
        return MunicipiosResposta.model_validate(resultado, from_attributes=True)
