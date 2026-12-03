from dataclasses import asdict
from typing import Annotated
from fastapi import Query
from canavis_api.aplicacao.consultar_mix import ConsultarMix
from canavis_api.aplicacao.consultar_panorama import ConsultarPanorama
from canavis_api.aplicacao.consultar_ranking import ConsultarRanking
from canavis_api.aplicacao.consultar_sensibilidade_mix import ConsultarSensibilidadeMix
from canavis_api.aplicacao.consultar_serie import ConsultarSerie
from canavis_api.aplicacao.consultar_tendencias import ConsultarTendencias
from canavis_api.apresentacao.controladores.base import ControladorBase
from canavis_api.apresentacao.esquemas import (
    ErroResposta,
    MixResposta,
    PanoramaResposta,
    RankingResposta,
    SensibilidadeMixResposta,
    SerieIndicadorResposta,
    TendenciasResposta,
)
from canavis_api.dominio.indicadores import IndicadorRanking, IndicadorSerie, Nivel, Ordem

PADRAO_TERRITORIO = r"^(uf|microrregiao|municipio):[0-9]{1,7}$"
PADRAO_UF = r"^[A-Za-z]{2}$"
Territorio = Annotated[str, Query(pattern=PADRAO_TERRITORIO)]
Ano = Annotated[int | None, Query(ge=1900, le=2100)]
_RESPOSTAS = {
    404: {"model": ErroResposta},
    422: {"model": ErroResposta},
    503: {"model": ErroResposta},
}


def _com_territorio(resultado) -> dict:
    dados = asdict(resultado)
    dados["territorio"] = dados.pop("territorio_id")
    return dados


class IndicadoresControlador(ControladorBase):
    def __init__(
        self,
        panorama: ConsultarPanorama,
        serie: ConsultarSerie,
        ranking: ConsultarRanking,
        mix: ConsultarMix,
        tendencias: ConsultarTendencias,
        sensibilidade: ConsultarSensibilidadeMix,
    ) -> None:
        self._panorama = panorama
        self._serie = serie
        self._ranking = ranking
        self._mix = mix
        self._tendencias = tendencias
        self._sensibilidade = sensibilidade
        super().__init__()

    def _registrar_rotas(self) -> None:
        rotas = (
            ("/indicadores/panorama", self.panorama, PanoramaResposta),
            ("/indicadores/serie", self.serie, SerieIndicadorResposta),
            ("/indicadores/ranking", self.ranking, RankingResposta),
            ("/indicadores/mix", self.mix, MixResposta),
            ("/indicadores/tendencias", self.tendencias, TendenciasResposta),
            ("/indicadores/sensibilidade-mix", self.sensibilidade_mix, SensibilidadeMixResposta),
        )
        for caminho, funcao, modelo in rotas:
            self.router.add_api_route(
                caminho, funcao, methods=["GET"], response_model=modelo, responses=_RESPOSTAS
            )

    def panorama(self, territorio: Territorio, ano: Ano = None) -> PanoramaResposta:
        resultado = self._panorama.executar(territorio, ano)
        return PanoramaResposta.model_validate(_com_territorio(resultado))

    def serie(
        self,
        territorio: Territorio,
        indicador: Annotated[IndicadorSerie, Query()] = IndicadorSerie.PRODUTIVIDADE_T_HA,
        ano_inicial: Ano = None,
        ano_final: Ano = None,
    ) -> SerieIndicadorResposta:
        resultado = self._serie.executar(territorio, indicador, ano_inicial, ano_final)
        return SerieIndicadorResposta.model_validate(_com_territorio(resultado))

    def ranking(
        self,
        nivel: Annotated[Nivel, Query()],
        indicador: Annotated[IndicadorRanking, Query()],
        ano: Ano = None,
        uf: Annotated[str | None, Query(pattern=PADRAO_UF)] = None,
        ordem: Annotated[Ordem, Query()] = Ordem.DESC,
        limite: Annotated[int, Query(ge=1, le=100)] = 10,
    ) -> RankingResposta:
        resultado = self._ranking.executar(nivel, indicador, ano, uf, ordem, limite)
        return RankingResposta.model_validate(resultado, from_attributes=True)

    def mix(
        self,
        uf: Annotated[str, Query(pattern=PADRAO_UF)],
        ano_inicial: Ano = None,
        ano_final: Ano = None,
    ) -> MixResposta:
        resultado = self._mix.executar(uf, ano_inicial, ano_final)
        return MixResposta.model_validate(resultado, from_attributes=True)

    def tendencias(
        self,
        nivel: Annotated[Nivel, Query()],
        uf: Annotated[str | None, Query(pattern=PADRAO_UF)] = None,
        janela: Annotated[int, Query()] = 10,
    ) -> TendenciasResposta:
        resultado = self._tendencias.executar(nivel, uf, janela)
        return TendenciasResposta.model_validate(resultado, from_attributes=True)

    def sensibilidade_mix(
        self, uf: Annotated[str, Query(pattern=PADRAO_UF)]
    ) -> SensibilidadeMixResposta:
        resultado = self._sensibilidade.executar(uf)
        return SensibilidadeMixResposta.model_validate(resultado, from_attributes=True)
