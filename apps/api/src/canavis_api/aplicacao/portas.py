from datetime import date
from typing import Protocol

from canavis_api.dominio.indicadores import (
    Construcao,
    FonteGold,
    IndicadorSerie,
    LinhaIndustria,
    CalculoSensibilidade,
    LinhaProducao,
    Metodologia,
    Nivel,
    PontoIndicador,
    Tendencia,
    Territorio,
)
from canavis_api.dominio.malha import Malha
from canavis_api.dominio.mercado import FonteMercado, PontoSerie
from canavis_api.dominio.producao import ProducaoUF
from canavis_api.dominio.territorio import Uf


class ProducaoRepositorio(Protocol):
    def disponivel(self) -> bool: ...

    def buscar_uf(self, uf: Uf, ano: int) -> ProducaoUF | None: ...


class MercadoRepositorio(Protocol):
    def disponivel(self) -> bool: ...
    def fontes(self, fonte_ids: tuple[str, ...]) -> tuple[FonteMercado, ...]: ...
    def pontos(
        self, serie_ids: tuple[str, ...], desde: date | None, ate: date | None
    ) -> list[PontoSerie]: ...


class IndicadoresRepositorio(Protocol):
    def territorios(self, nivel: Nivel | None, cod_uf: str | None) -> tuple[Territorio, ...]: ...
    def fontes_gold(self) -> tuple[FonteGold, ...]: ...
    def anos_presentes(self) -> tuple[tuple[str, int], ...]: ...
    def situacao_ultimo_levantamento(self, fonte_id: str) -> str | None: ...
    def territorio(self, territorio_id: str) -> Territorio | None: ...
    def linhas(self, nivel: Nivel, ano: int) -> tuple[LinhaProducao, ...]: ...
    def serie(
        self, territorio_id: str, nivel: Nivel, indicador: IndicadorSerie
    ) -> tuple[PontoIndicador, ...]: ...
    def quebra(self, territorio_id: str, nivel: Nivel, ano: int) -> tuple[int, bool] | None: ...
    def industria_no_ano(self, ano: int) -> tuple[LinhaIndustria, ...]: ...
    def industria(self, territorio_id: str) -> tuple[LinhaIndustria, ...]: ...


class CalculoIndicadores(Protocol):
    def ultimo_ano_por_fonte(
        self, anos_presentes: tuple[tuple[str, int], ...]
    ) -> dict[str, int]: ...
    def produtividade_ponderada(
        self, quantidades: list[float | None], areas: list[float | None]
    ) -> float | None: ...
    def participacao(self, valor: float | None, total: float | None) -> float | None: ...
    def desvio_vs_selecao(
        self,
        produtividade: float | None,
        quantidades: list[float | None],
        areas: list[float | None],
    ) -> float | None: ...
    def desvio_vs_grupo(
        self,
        produtividade: float | None,
        tier: str | None,
        quantidades: list[float | None],
        areas: list[float | None],
    ) -> float | None: ...
    def share_atr_acucar(
        self, acucar_mil_t: float | None, anidro_mil_l: float | None, hidratado_mil_l: float | None
    ) -> float | None: ...
    def share_atr_etanol(
        self, acucar_mil_t: float | None, anidro_mil_l: float | None, hidratado_mil_l: float | None
    ) -> float | None: ...
    def atr_acucar_kg(self, acucar_mil_t: float | None) -> float | None: ...
    def atr_etanol_kg(
        self, anidro_mil_l: float | None, hidratado_mil_l: float | None
    ) -> float | None: ...
    def tendencias(self, anos: list[int], valores: list[float | None]) -> tuple[Tendencia, ...]: ...
    def sensibilidade_share_preco(
        self,
        shares: dict[int, float],
        preco_usd_kg: list[tuple[date, float]],
        cambio_brl_usd: list[tuple[date, float]],
    ) -> CalculoSensibilidade: ...


class CatalogoRepositorio(Protocol):
    def carregar(self) -> Metodologia: ...


class ConstrucaoRepositorio(Protocol):
    def carregar(self) -> Construcao | None: ...


class MalhaRepositorio(Protocol):
    def malha(self, nivel: Nivel) -> Malha | None: ...
