from typing import Annotated, Literal

from fastapi import Query

from canavis_api.aplicacao.sugerir_afrouxamento import SugerirAfrouxamento
from canavis_api.apresentacao.controladores.base import ControladorBase
from canavis_api.apresentacao.controladores.indicadores import PADRAO_UF
from canavis_api.apresentacao.esquemas import ErroResposta, SugestaoResposta
from canavis_api.dominio.indicadores import Sugestao

AnoObrigatorio = Annotated[int, Query(ge=1900, le=2100)]


def _resposta(resultado: Sugestao) -> SugestaoResposta:
    return SugestaoResposta.model_validate(resultado, from_attributes=True)


class FiltrosControlador(ControladorBase):
    def __init__(self, sugerir: SugerirAfrouxamento) -> None:
        self._sugerir = sugerir
        super().__init__()

    def _registrar_rotas(self) -> None:
        respostas = {
            404: {"model": ErroResposta},
            422: {"model": ErroResposta},
            503: {"model": ErroResposta},
        }
        for caminho, acao in (
            ("/filtros/municipios/sugestao", self.municipios),
            ("/filtros/panorama/sugestao", self.panorama),
            ("/filtros/prioridades/sugestao", self.prioridades),
        ):
            self.router.add_api_route(
                caminho,
                acao,
                methods=["GET"],
                response_model=SugestaoResposta,
                responses=respostas,
            )

    def municipios(
        self,
        uf: Annotated[str, Query(pattern=PADRAO_UF)] = "PB",
        ano: Annotated[int | None, Query(ge=1900, le=2100)] = None,
        micro: Annotated[str | None, Query(pattern=r"^\d{5}$")] = None,
        area_min: Annotated[float, Query(ge=0, le=1e9)] = 0,
    ) -> SugestaoResposta:
        return _resposta(self._sugerir.municipios(uf, ano, micro, area_min))

    def panorama(
        self,
        ano: AnoObrigatorio,
        tier: Annotated[Literal["grande", "media", "pequena"] | None, Query()] = None,
    ) -> SugestaoResposta:
        return _resposta(self._sugerir.panorama(ano, tier))

    def prioridades(
        self,
        ano: AnoObrigatorio,
        uf: Annotated[str, Query(pattern=PADRAO_UF)] = "PB",
    ) -> SugestaoResposta:
        return _resposta(self._sugerir.prioridades(uf, ano))
