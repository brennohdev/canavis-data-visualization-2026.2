from dataclasses import dataclass
from enum import StrEnum
from typing import Literal


class Nivel(StrEnum):
    UF = "uf"
    MICRORREGIAO = "microrregiao"
    MUNICIPIO = "municipio"


class IndicadorRanking(StrEnum):
    PRODUTIVIDADE_PONDERADA = "produtividade_ponderada"
    PARTICIPACAO_REGIONAL = "participacao_regional"
    DESVIO_VS_SELECAO = "desvio_vs_selecao"
    DESVIO_VS_GRUPO = "desvio_vs_grupo"
    QUANTIDADE_PRODUZIDA_T = "quantidade_produzida_t"
    AREA_COLHIDA_HA = "area_colhida_ha"


class IndicadorSerie(StrEnum):
    PRODUTIVIDADE_T_HA = "produtividade_t_ha"
    NIVEL_SUAVIZADO_T_HA = "nivel_suavizado_t_ha"
    OSCILACAO_T_HA = "oscilacao_t_ha"
    QUANTIDADE_PRODUZIDA_T = "quantidade_produzida_t"
    AREA_COLHIDA_HA = "area_colhida_ha"


class Ordem(StrEnum):
    ASC = "asc"
    DESC = "desc"


@dataclass(frozen=True)
class Territorio:
    territorio_id: str
    nome: str
    nivel: str
    uf: str | None
    tier: str | None


@dataclass(frozen=True)
class FonteGold:
    fonte_id: str
    nome: str
    periodicidade: str
    url: str


@dataclass(frozen=True)
class FonteDados:
    fonte_id: str
    nome: str
    tipo: str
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
    nao_oficial: bool = False


@dataclass(frozen=True)
class Saude:
    dados: bool
    fontes: tuple[FonteDados, ...]


@dataclass(frozen=True)
class Tendencia:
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
    inclinacao_robusta_t_ha_ano: float | None = None
    robusta_concorda: bool | None = None


@dataclass(frozen=True)
class Parametro:
    id: str
    valor: float
    unidade: str
    status: str
    origem: str


@dataclass(frozen=True)
class IndicadorCatalogo:
    id: str
    nome: str
    definicao: str
    formula: str
    unidade: str
    sentido: str
    periodicidade: str
    fonte_id: str
    ultimo_ano: int | None
    niveis: tuple[str, ...]
    tratamento_ausencia: str
    limitacoes: tuple[str, ...]
    nome_tecnico: str | None = None


@dataclass(frozen=True)
class LimitacaoGeral:
    id: str
    titulo: str
    texto: str
    referencias: tuple[str, ...]
    nome_tecnico: str | None = None


@dataclass(frozen=True)
class NotaFonte:
    fonte_id: str
    nome: str | None
    licenca: str
    termos_url: str
    confirmada: bool
    nota: str | None


@dataclass(frozen=True)
class FonteForaDoApp:
    fonte_id: str
    nome: str
    url: str
    licenca: str
    termos_url: str
    confirmada: bool
    nota: str | None


@dataclass(frozen=True)
class GrupoDeFontes:
    id: str
    titulo: str
    fontes: tuple[str, ...]


@dataclass(frozen=True)
class Metodologia:
    versao: int
    parametros: tuple[Parametro, ...]
    indicadores: tuple[IndicadorCatalogo, ...]
    limitacoes: tuple[LimitacaoGeral, ...] = ()
    notas_fontes: tuple[NotaFonte, ...] = ()
    fontes_fora_do_app: tuple[FonteForaDoApp, ...] = ()
    grupos_de_fontes: tuple[GrupoDeFontes, ...] = ()


@dataclass(frozen=True)
class FonteMetodologia:
    fonte_id: str
    nome: str
    url: str
    licenca: str | None
    termos_url: str | None
    termos_confirmados: bool
    nao_oficial: bool
    em_uso: bool
    nota: str | None
    grupo_id: str
    ultimo_ano: int | None
    dado_ate: str | None
    coletado_em: str | None


@dataclass(frozen=True)
class Construcao:
    construido_em: str
    coletas: dict[str, str]


@dataclass(frozen=True)
class Atualizacao:
    periodo_de_referencia_ate: int | None
    ultima_coleta: str | None
    processado_em: str | None


@dataclass(frozen=True)
class MetodologiaPublicada:
    versao: int
    parametros: tuple[Parametro, ...]
    indicadores: tuple[IndicadorCatalogo, ...]
    limitacoes: tuple[LimitacaoGeral, ...]
    grupos_de_fontes: tuple[GrupoDeFontes, ...]
    fontes: tuple[FonteMetodologia, ...]
    atualizacao: Atualizacao


class OrdenarMunicipios(StrEnum):
    NOME = "nome"
    PRODUTIVIDADE_T_HA = "produtividade_t_ha"
    QUANTIDADE_PRODUZIDA_T = "quantidade_produzida_t"
    AREA_COLHIDA_HA = "area_colhida_ha"
    PARTICIPACAO_AREA_PB = "participacao_area_pb"


SERIE_SOMENTE_UF_E_MICRORREGIAO = (
    IndicadorSerie.NIVEL_SUAVIZADO_T_HA,
    IndicadorSerie.OSCILACAO_T_HA,
)
UNIDADE_SERIE = {
    IndicadorSerie.PRODUTIVIDADE_T_HA: "t/ha",
    IndicadorSerie.NIVEL_SUAVIZADO_T_HA: "t/ha",
    IndicadorSerie.OSCILACAO_T_HA: "t/ha",
    IndicadorSerie.QUANTIDADE_PRODUZIDA_T: "t",
    IndicadorSerie.AREA_COLHIDA_HA: "ha",
}
FONTE_PRODUCAO = "ibge_pam_1612"
SEM_REGISTRO = "sem_registro"


@dataclass(frozen=True)
class LinhaProducao:
    territorio_id: str
    nome: str
    uf: str | None
    tier: str | None
    quantidade_produzida_t: float | None
    area_colhida_ha: float | None
    produtividade_t_ha: float | None
    nivel_suavizado_t_ha: float | None
    oscilacao_t_ha: float | None
    situacao: str
    microrregiao: str | None = None


@dataclass(frozen=True)
class LinhaIndustria:
    ano: int
    safra: str
    situacao_levantamento: str | None
    producao_acucar_mil_t: float | None
    producao_etanol_anidro_mil_l: float | None
    producao_etanol_hidratado_mil_l: float | None


@dataclass(frozen=True)
class PontoIndicador:
    ano: int
    valor: float | None
    situacao: str


@dataclass(frozen=True)
class IndicadorValor:
    id: str
    nome: str
    unidade: str
    sentido: str
    valor: float | None


@dataclass(frozen=True)
class IndustriaPanorama:
    safra: str
    situacao_levantamento: str | None


@dataclass(frozen=True)
class Panorama:
    territorio_id: str
    ano: int
    situacao: str
    quantidade_produzida_t: float | None
    area_colhida_ha: float | None
    industria: IndustriaPanorama | None
    indicadores: tuple[IndicadorValor, ...]


@dataclass(frozen=True)
class SerieIndicador:
    territorio_id: str
    indicador: IndicadorSerie
    unidade: str
    pontos: tuple[PontoIndicador, ...]
    tendencias: tuple[Tendencia, ...]


@dataclass(frozen=True)
class ItemRanking:
    posicao: int | None
    territorio_id: str
    nome: str
    valor: float | None
    situacao: str


@dataclass(frozen=True)
class Ranking:
    nivel: Nivel
    indicador: IndicadorRanking
    ano: int
    itens: tuple[ItemRanking, ...]
    status: Literal["ok", "base_insuficiente"] = "ok"
    referencia_produtividade_t_ha: float | None = None


@dataclass(frozen=True)
class PontoMix:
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


@dataclass(frozen=True)
class Mix:
    uf: str
    pontos: tuple[PontoMix, ...]


@dataclass(frozen=True)
class CoberturaMunicipios:
    presente: int
    sem_producao: int
    suprimido: int
    sem_registro: int


@dataclass(frozen=True)
class ItemMunicipio:
    territorio_id: str
    nome: str
    quantidade_produzida_t: float | None
    area_colhida_ha: float | None
    produtividade_t_ha: float | None
    participacao_area_pb: float | None
    situacao: str
    microrregiao: str | None = None


@dataclass(frozen=True)
class Municipios:
    ano: int
    cobertura: CoberturaMunicipios
    itens: tuple[ItemMunicipio, ...]


class FiltroSugerido(StrEnum):
    AREA_MIN = "area_min"
    MICRO = "micro"
    TIER = "tier"
    ANO = "ano"
    UF = "uf"


@dataclass(frozen=True)
class SugestaoFiltro:
    filtro: FiltroSugerido
    resultados: int
    valor: str | None = None


@dataclass(frozen=True)
class Sugestao:
    resultados: int
    sugestao: SugestaoFiltro | None


JANELAS_DE_TENDENCIA = (5, 10, 21)


@dataclass(frozen=True)
class TendenciaTerritorio:
    territorio_id: str
    nome: str
    status: str
    classe: str
    classe_sem_ultimo_ano: str | None
    inclinacao_t_ha_ano: float | None
    ic95_inferior: float | None
    ic95_superior: float | None
    inclinacao_robusta_t_ha_ano: float | None
    robusta_concorda: bool | None
    n: int
    ano_inicial: int | None
    ano_final: int | None


@dataclass(frozen=True)
class Tendencias:
    nivel: Nivel
    janela: int
    itens: tuple[TendenciaTerritorio, ...]


@dataclass(frozen=True)
class SafraSensibilidade:
    ano: int
    safra: str
    share_atr_acucar: float
    preco_reais_t: float


@dataclass(frozen=True)
class LeituraSensibilidade:
    base: str
    janela_preco: str
    status: str
    n: int
    rho: float | None = None
    rho_ic95_inferior: float | None = None
    rho_ic95_superior: float | None = None
    inclinacao: float | None = None
    inclinacao_ic95_inferior: float | None = None
    inclinacao_ic95_superior: float | None = None
    passo_do_preco: float | None = None
    p_permutacao: float | None = None
    p_ajustado: float | None = None
    leitura: str | None = None


@dataclass(frozen=True)
class PontoDaFaixa:
    preco_reais_t: float
    central: float
    inferior: float
    superior: float


@dataclass(frozen=True)
class CalculoSensibilidade:
    safras: tuple[tuple[int, float, float], ...]
    leituras: tuple[LeituraSensibilidade, ...]
    faixa: tuple[PontoDaFaixa, ...]


@dataclass(frozen=True)
class SensibilidadeMix:
    uf: str
    status: str
    fonte_preco: str
    fonte_cambio: str
    safras: tuple[SafraSensibilidade, ...]
    leituras: tuple[LeituraSensibilidade, ...]
    faixa: tuple[PontoDaFaixa, ...] = ()
