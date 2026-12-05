from typing import Annotated

from fastapi import Query

from canavis_api.aplicacao.consultar_insights import ConsultarInsights
from canavis_api.apresentacao.controladores.base import ControladorBase
from canavis_api.apresentacao.controladores.indicadores import Ano, PADRAO_UF, Territorio
from canavis_api.apresentacao.esquemas import ErroResposta, InsightsResposta
from canavis_api.dominio.erros import TerritorioNaoEncontrado
from canavis_api.dominio.insights import Referencia
from canavis_api.dominio.territorio import uf_por_sigla

Meta = Annotated[float | None, Query(gt=0, allow_inf_nan=False)]


class InsightsControlador(ControladorBase):
    def __init__(self, consultar: ConsultarInsights) -> None:
        self._consultar = consultar
        super().__init__()

    def _registrar_rotas(self) -> None:
        for caminho, acao in (("/insights", self.insights), ("/prioridades", self.prioridades)):
            self.router.add_api_route(
                caminho,
                acao,
                methods=["GET"],
                response_model=InsightsResposta,
                responses={codigo: {"model": ErroResposta} for codigo in (404, 422, 503)},
            )

    def insights(
        self,
        territorio: Territorio = "uf:25",
        ano: Ano = None,
        ref: Referencia = "selecao",
        meta: Meta = None,
        mercado: bool = False,
    ) -> InsightsResposta:
        return self._resposta(territorio, ano, ref, meta, mercado)

    def prioridades(
        self,
        uf: Annotated[str, Query(pattern=PADRAO_UF)] = "PB",
        ano: Ano = None,
        n: Annotated[int, Query(ge=1, le=3)] = 3,
        mercado: bool = False,
    ) -> InsightsResposta:
        alvo = uf_por_sigla(uf)
        if alvo is None:
            raise TerritorioNaoEncontrado(uf)
        return self._resposta(f"uf:{alvo.cod_ibge}", ano, "grupo", None, mercado, n)

    def _resposta(
        self,
        territorio: str,
        ano: int | None,
        ref: Referencia,
        meta: float | None,
        mercado: bool,
        n: int | None = None,
    ) -> InsightsResposta:
        itens = self._consultar.executar(territorio, ano, ref, meta, mercado, n)
        return InsightsResposta.model_validate({"itens": itens}, from_attributes=True)
