from datetime import date
from typing import Any, Literal

from pydantic import BaseModel, Field

from canavis_api.dominio.indicadores import FiltroSugerido, IndicadorRanking, IndicadorSerie, Nivel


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


class CenarioMetaResposta(BaseModel):
    model_config = {"from_attributes": True}

    id: Literal["base", "alt1", "alt2", "ativo"]
    rotulo: str
    meta_t_ha: float
    distancia_t_ha: float
    distancia_pct: float
    anos_atingidos: int
    anos_total: int
    leitura: InsightResposta


class CenarioPrecoResposta(BaseModel):
    model_config = {"from_attributes": True}

    id: Literal["base", "alt1", "alt2", "ativo"]
    rotulo: str
    ice_us_centavos_lb: float
    cambio_reais_por_us: float
    us_por_t: float
    reais_por_t: float
    variacao_base_pct: float | None
    variacao_90_dias_pct: float | None
    leitura: InsightResposta


class PontoAnualResposta(BaseModel):
    model_config = {"from_attributes": True}

    ano: int
    valor: float


class SimulacaoResposta(BaseModel):
    model_config = {"from_attributes": True}

    uf: str
    territorio: str
    ano: int
    produtividade_t_ha: float
    grupo: str
    inicio_janela: int
    fim_janela: int
    ativo: bool
    metas: tuple[CenarioMetaResposta, ...]
    precos: tuple[CenarioPrecoResposta, ...]
    serie: tuple[PontoAnualResposta, ...]
    data_preco: date | None
    leitura: tuple[InsightResposta, ...]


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


class AreaMalhaResposta(BaseModel):
    territorio_id: str
    geometria: dict[str, Any]


class MalhaResposta(BaseModel):
    atribuicao: str
    areas: list[AreaMalhaResposta]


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
    periodicidade: str
    fonte_id: str
    ultimo_ano: int | None
    niveis: list[Nivel]
    tratamento_ausencia: str
    limitacoes: list[str]
    nome_tecnico: str | None = None


class LimitacaoGeralResposta(BaseModel):
    id: str
    titulo: str
    texto: str
    nome_tecnico: str | None = None


class GrupoDeFontesResposta(BaseModel):
    id: str
    titulo: str


class FonteMetodologiaResposta(BaseModel):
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


class AtualizacaoResposta(BaseModel):
    periodo_de_referencia_ate: int | None
    ultima_coleta: str | None
    processado_em: str | None


class MetodologiaResposta(BaseModel):
    versao: int
    atualizacao: AtualizacaoResposta
    parametros: list[ParametroResposta]
    indicadores: list[IndicadorCatalogoResposta]
    limitacoes: list[LimitacaoGeralResposta]
    grupos_de_fontes: list[GrupoDeFontesResposta]
    fontes: list[FonteMetodologiaResposta]


class SugestaoFiltroResposta(BaseModel):
    filtro: FiltroSugerido
    resultados: int
    valor: str | None


class SugestaoResposta(BaseModel):
    resultados: int
    sugestao: SugestaoFiltroResposta | None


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
    inclinacao_robusta_t_ha_ano: float | None
    robusta_concorda: bool | None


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
    referencia_produtividade_t_ha: float | None = Field(
        description=(
            "Produtividade do Brasil: produção somada dividida pela área colhida somada "
            "das UFs com os dois valores disponíveis. Só acompanha o ranking de produtividade por UF."
        )
    )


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


class TendenciaTerritorioResposta(BaseModel):
    territorio_id: str
    nome: str
    status: str
    classe: Literal["sobe", "estavel", "cai", "indisponivel"]
    classe_sem_ultimo_ano: str | None
    inclinacao_t_ha_ano: float | None
    ic95_inferior: float | None
    ic95_superior: float | None
    inclinacao_robusta_t_ha_ano: float | None
    robusta_concorda: bool | None
    n: int
    ano_inicial: int | None
    ano_final: int | None


class TendenciasResposta(BaseModel):
    nivel: Nivel
    janela: int
    itens: list[TendenciaTerritorioResposta]


class SafraSensibilidadeResposta(BaseModel):
    ano: int
    safra: str
    share_atr_acucar: float
    preco_reais_t: float


class LeituraSensibilidadeResposta(BaseModel):
    base: Literal["niveis", "variacoes"]
    janela_preco: Literal["antes", "durante"]
    status: str
    n: int
    rho: float | None
    rho_ic95_inferior: float | None
    rho_ic95_superior: float | None
    inclinacao: float | None
    inclinacao_ic95_inferior: float | None
    inclinacao_ic95_superior: float | None
    passo_do_preco: float | None
    p_permutacao: float | None
    p_ajustado: float | None
    leitura: Literal["positiva", "negativa", "sem_relacao_clara", "sinal_isolado"] | None


class PontoDaFaixaResposta(BaseModel):
    preco_reais_t: float
    central: float
    inferior: float
    superior: float


class SensibilidadeMixResposta(BaseModel):
    uf: str
    status: Literal["ok", "dados_insuficientes", "mercado_indisponivel"]
    fonte_preco: str
    fonte_cambio: str
    safras: list[SafraSensibilidadeResposta]
    leituras: list[LeituraSensibilidadeResposta]
    faixa: list[PontoDaFaixaResposta]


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
