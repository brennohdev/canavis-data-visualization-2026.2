from datetime import date
from typing import Literal

from pydantic import BaseModel

from canavis_api.dominio.indicadores import IndicadorRanking, IndicadorSerie, Nivel


class InsightResposta(BaseModel):
    model_config = {"from_attributes": True}

    regra_id: str
    funcao: Literal["descrever", "destacar", "sugerir"]
    texto: str
    severidade: Literal["info", "atencao", "recusa"]
    evidencias: dict[str, str | int | float]
    limitacoes: tuple[str, ...]


class InsightsResposta(BaseModel):
    itens: tuple[InsightResposta, ...]


class ProducaoUFResposta(BaseModel):
    sigla: str
    territorio_id: str
    nome: str
    ano: int
    produtividade_t_ha: float | None
    quantidade_produzida_t: float | None
    area_colhida_ha: float | None


class FonteSaudeResposta(BaseModel):
    fonte_id: str
    ultimo_ano: int | None
    defasagem_anos: int | None


class SaudeResposta(BaseModel):
    status: str
    dados: bool
    fontes: list[FonteSaudeResposta] = []


class ErroResposta(BaseModel):
    detail: str


class FonteResposta(BaseModel):
    fonte_id: str
    nome: str
    status: str
    origem: str
    coletado_em: str | None
    defasagem_dias: int | None
    licenca: str
    atribuicao: str
    url: str
    nao_oficial: bool
    erro: str | None
    dado_ate: str | None


class PontoResposta(BaseModel):
    data: date
    valor: float


class SerieResposta(BaseModel):
    serie_id: str
    fonte_id: str
    unidade: str | None
    agregacao: str
    pontos: list[PontoResposta]


class MercadoResposta(BaseModel):
    fontes: list[FonteResposta]
    series: list[SerieResposta]
    observacoes: list[str]


class FonteDadosResposta(BaseModel):
    fonte_id: str
    nome: str
    tipo: Literal["gold", "externa"]
    periodicidade: str | None
    primeiro_ano: int | None
    ultimo_ano: int | None
    rotulo_ultimo: str | None
    defasagem_anos: int | None
    defasagem_dias: int | None
    coletado_em: str | None
    dado_ate: str | None
    status: str
    url: str
    licenca: str | None


class FontesResposta(BaseModel):
    fontes: list[FonteDadosResposta]


class TerritorioResposta(BaseModel):
    territorio_id: str
    nome: str
    nivel: Nivel
    uf: str | None
    tier: str | None


class TerritoriosResposta(BaseModel):
    territorios: list[TerritorioResposta]


class ParametroResposta(BaseModel):
    id: str
    valor: float
    unidade: str
    status: str
    origem: str


class IndicadorCatalogoResposta(BaseModel):
    id: str
    nome: str
    definicao: str
    formula: str
    unidade: str
    sentido: str
    fonte_id: str
    ultimo_ano: int | None
    niveis: list[Nivel]
    tratamento_ausencia: str
    limitacoes: list[str]


class MetodologiaResposta(BaseModel):
    versao: int
    parametros: list[ParametroResposta]
    indicadores: list[IndicadorCatalogoResposta]


class IndicadorValorResposta(BaseModel):
    id: str
    nome: str
    unidade: str
    sentido: str
    valor: float | None


class IndustriaPanoramaResposta(BaseModel):
    safra: str
    situacao_levantamento: str | None


class PanoramaResposta(BaseModel):
    territorio: str
    ano: int
    situacao: str
    quantidade_produzida_t: float | None
    area_colhida_ha: float | None
    industria: IndustriaPanoramaResposta | None
    indicadores: list[IndicadorValorResposta]


class PontoIndicadorResposta(BaseModel):
    ano: int
    valor: float | None
    situacao: str


class TendenciaResposta(BaseModel):
    janela: int
    sem_ultimo_ano: bool
    inclinacao_t_ha_ano: float | None
    erro_padrao: float | None
    ic95_inferior: float | None
    ic95_superior: float | None
    n: int
    ano_inicial: int | None
    ano_final: int | None
    classe: str
    status: str


class SerieIndicadorResposta(BaseModel):
    territorio: str
    indicador: IndicadorSerie
    unidade: str
    pontos: list[PontoIndicadorResposta]
    tendencias: list[TendenciaResposta]


class ItemRankingResposta(BaseModel):
    posicao: int | None
    territorio_id: str
    nome: str
    valor: float | None
    situacao: str


class RankingResposta(BaseModel):
    nivel: Nivel
    indicador: IndicadorRanking
    ano: int
    itens: list[ItemRankingResposta]
    status: Literal["ok", "base_insuficiente"]


class PontoMixResposta(BaseModel):
    ano: int
    safra: str
    situacao_levantamento: str | None
    producao_acucar_mil_t: float | None
    producao_etanol_anidro_mil_l: float | None
    producao_etanol_hidratado_mil_l: float | None
    atr_acucar_kg: float | None
    atr_etanol_kg: float | None
    share_atr_acucar: float | None
    share_atr_etanol: float | None


class MixResposta(BaseModel):
    uf: str
    pontos: list[PontoMixResposta]


class CoberturaMunicipiosResposta(BaseModel):
    presente: int
    sem_producao: int
    suprimido: int
    sem_registro: int


class ItemMunicipioResposta(BaseModel):
    territorio_id: str
    nome: str
    quantidade_produzida_t: float | None
    area_colhida_ha: float | None
    produtividade_t_ha: float | None
    participacao_area_pb: float | None
    situacao: str
    microrregiao: str | None = None


class MunicipiosResposta(BaseModel):
    ano: int
    cobertura: CoberturaMunicipiosResposta
    itens: list[ItemMunicipioResposta]
