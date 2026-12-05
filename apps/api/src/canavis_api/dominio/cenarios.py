from dataclasses import dataclass
from typing import Protocol
from canavis_api.dominio.insights import Insight

LIMITES_META = (40.0, 100.0)
LIMITES_CAMBIO = (2.0, 10.0)
LIMITES_ICE = (5.0, 60.0)
US_CENTAVOS_LIBRA_PARA_US_TONELADA = 22.0462
AUMENTO_CAMBIO_ALTERNATIVO = 0.10
QUEDA_ICE_ALTERNATIVA = 0.15
ANOS_DA_JANELA = 11


def reais_por_tonelada(ice: float, cambio: float) -> float:
    return ice * US_CENTAVOS_LIBRA_PARA_US_TONELADA * cambio


@dataclass(frozen=True)
class LeituraMeta:
    territorio: str
    ano: int
    produtividade: float
    meta: float
    rotulo: str
    anos_atingidos: int
    anos_total: int
    inicio: int
    fim: int
    maximo: float
    ano_maximo: int
    dominante: tuple[str, float] | None = None


@dataclass(frozen=True)
class LeituraPreco:
    rotulo: str
    ice: float
    cambio: float
    reais_por_t: float
    base_reais_por_t: float | None
    data: str
    variacao_90_dias: float | None = None


class EngineCenarios(Protocol):
    def ler_meta(self, dados: LeituraMeta) -> Insight: ...
    def ler_preco(self, dados: LeituraPreco) -> Insight: ...


@dataclass(frozen=True)
class CenarioMeta:
    id: str
    rotulo: str
    meta_t_ha: float
    distancia_t_ha: float
    distancia_pct: float
    anos_atingidos: int
    anos_total: int
    leitura: Insight


@dataclass(frozen=True)
class CenarioPreco:
    id: str
    rotulo: str
    ice_us_centavos_lb: float
    cambio_reais_por_us: float
    us_por_t: float
    reais_por_t: float
    variacao_base_pct: float | None
    variacao_90_dias_pct: float | None
    leitura: Insight


@dataclass(frozen=True)
class PontoAnual:
    ano: int
    valor: float


@dataclass(frozen=True)
class Simulacao:
    uf: str
    territorio: str
    ano: int
    produtividade_t_ha: float
    grupo: str
    inicio_janela: int
    fim_janela: int
    ativo: bool
    metas: tuple[CenarioMeta, ...]
    precos: tuple[CenarioPreco, ...]
    serie: tuple[PontoAnual, ...]
    data_preco: str | None
    leitura: tuple[Insight, ...]
