import math
from canavis_api.dominio.indicadores import (
    FonteGold,
    IndicadorSerie,
    LinhaIndustria,
    LinhaProducao,
    Nivel,
    PontoIndicador,
    SERIE_SOMENTE_UF_E_MICRORREGIAO,
    Territorio,
)
from canavis_api.dominio.territorio import sigla_por_cod_ibge
from canavis_api.repositorios.gold_duckdb import GoldDuckDB

_SQL_TERRITORIOS = (
    "SELECT territorio_id, nome_territorio, nivel_territorial, cod_uf, tier FROM v_dim_territorio "
    "WHERE (?::VARCHAR IS NULL OR nivel_territorial = ?) AND (?::VARCHAR IS NULL OR cod_uf = ?) "
    "ORDER BY nome_territorio_sem_acento, territorio_id"
)
_SQL_FONTES = "SELECT fonte_id, fonte, periodicidade, url FROM v_dim_fonte ORDER BY fonte_id"
_SQL_ANOS = (
    "SELECT DISTINCT fonte_id, ano_referencia FROM v_matriz WHERE situacao = 'presente' "
    "ORDER BY fonte_id, ano_referencia"
)
_SQL_SITUACAO = (
    "SELECT situacao_levantamento FROM v_industria WHERE fonte_id = ? AND ano_alinhamento IS NOT NULL "
    "ORDER BY ano_alinhamento DESC LIMIT 1"
)


_VIEW_FATO = {
    Nivel.UF: "v_fato_uf",
    Nivel.MICRORREGIAO: "v_fato_microrregiao",
    Nivel.MUNICIPIO: "v_fato_municipio",
}
_COLUNA_SERIE = {
    IndicadorSerie.PRODUTIVIDADE_T_HA: "produtividade_t_ha",
    IndicadorSerie.NIVEL_SUAVIZADO_T_HA: "nivel_suavizado_t_ha",
    IndicadorSerie.OSCILACAO_T_HA: "oscilacao_t_ha",
    IndicadorSerie.QUANTIDADE_PRODUZIDA_T: "quantidade_produzida_t",
    IndicadorSerie.AREA_COLHIDA_HA: "area_colhida_ha",
}
_COM_SUAVIZACAO = (Nivel.UF, Nivel.MICRORREGIAO)
_SQL_TERRITORIO = (
    "SELECT territorio_id, nome_territorio, nivel_territorial, cod_uf, tier FROM v_dim_territorio "
    "WHERE territorio_id = ?"
)


def _sql_linhas(nivel: Nivel) -> str:
    suavizacao = (
        "f.nivel_suavizado_t_ha, f.oscilacao_t_ha"
        if nivel in _COM_SUAVIZACAO
        else "CAST(NULL AS DOUBLE), CAST(NULL AS DOUBLE)"
    )
    return (
        "SELECT d.territorio_id, d.nome_territorio, d.cod_uf, d.tier, "
        "f.quantidade_produzida_t, f.area_colhida_ha, f.produtividade_t_ha, "
        f"{suavizacao}, COALESCE(f.situacao_quantidade, 'sem_registro'), d.cod_microrregiao "
        f"FROM v_dim_territorio d LEFT JOIN {_VIEW_FATO[nivel]} f "
        "ON f.territorio_id = d.territorio_id AND f.ano_referencia = ? "
        "WHERE d.nivel_territorial = ? ORDER BY d.nome_territorio_sem_acento, d.territorio_id"
    )


_SQL_LINHAS = {nivel: _sql_linhas(nivel) for nivel in Nivel}
_SQL_SERIE = {
    (nivel, indicador): (
        f"SELECT ano_referencia, {coluna}, situacao_quantidade FROM {_VIEW_FATO[nivel]} "
        "WHERE territorio_id = ? ORDER BY ano_referencia"
    )
    for nivel in Nivel
    for indicador, coluna in _COLUNA_SERIE.items()
    if nivel in _COM_SUAVIZACAO or indicador not in SERIE_SOMENTE_UF_E_MICRORREGIAO
}
_SQL_INDUSTRIA = (
    "SELECT ano_alinhamento, safra, situacao_levantamento, producao_acucar_mil_t, "
    "producao_etanol_anidro_mil_l, producao_etanol_hidratado_mil_l FROM v_industria "
    "WHERE territorio_id = ? AND ano_alinhamento IS NOT NULL ORDER BY ano_alinhamento"
)


def _numero(valor) -> float | None:
    if valor is None:
        return None
    numero = float(valor)
    return None if math.isnan(numero) else numero


def _territorio(linha) -> Territorio:
    return Territorio(linha[0], linha[1], linha[2], sigla_por_cod_ibge(linha[3]), linha[4])


class IndicadoresDuckDB:
    def __init__(self, gold: GoldDuckDB) -> None:
        self._gold = gold

    def territorios(self, nivel: Nivel | None, cod_uf: str | None) -> tuple[Territorio, ...]:
        valor_nivel = None if nivel is None else nivel.value
        linhas = self._gold.executar(_SQL_TERRITORIOS, [valor_nivel, valor_nivel, cod_uf, cod_uf])
        return tuple(_territorio(linha) for linha in linhas)

    def fontes_gold(self) -> tuple[FonteGold, ...]:
        return tuple(FonteGold(*linha) for linha in self._gold.executar(_SQL_FONTES))

    def anos_presentes(self) -> tuple[tuple[str, int], ...]:
        return tuple((linha[0], int(linha[1])) for linha in self._gold.executar(_SQL_ANOS))

    def situacao_ultimo_levantamento(self, fonte_id: str) -> str | None:
        linhas = self._gold.executar(_SQL_SITUACAO, [fonte_id])
        return linhas[0][0] if linhas else None

    def territorio(self, territorio_id: str) -> Territorio | None:
        linhas = self._gold.executar(_SQL_TERRITORIO, [territorio_id])
        return _territorio(linhas[0]) if linhas else None

    def linhas(self, nivel: Nivel, ano: int) -> tuple[LinhaProducao, ...]:
        linhas = self._gold.executar(_SQL_LINHAS[nivel], [ano, nivel.value])
        return tuple(
            LinhaProducao(
                territorio_id=linha[0],
                nome=linha[1],
                uf=sigla_por_cod_ibge(linha[2]),
                tier=linha[3],
                quantidade_produzida_t=_numero(linha[4]),
                area_colhida_ha=_numero(linha[5]),
                produtividade_t_ha=_numero(linha[6]),
                nivel_suavizado_t_ha=_numero(linha[7]),
                oscilacao_t_ha=_numero(linha[8]),
                situacao=linha[9],
                microrregiao=linha[10] if nivel is Nivel.MUNICIPIO else None,
            )
            for linha in linhas
        )

    def serie(
        self, territorio_id: str, nivel: Nivel, indicador: IndicadorSerie
    ) -> tuple[PontoIndicador, ...]:
        linhas = self._gold.executar(_SQL_SERIE[(nivel, indicador)], [territorio_id])
        return tuple(PontoIndicador(int(linha[0]), _numero(linha[1]), linha[2]) for linha in linhas)

    def quebra(self, territorio_id: str, nivel: Nivel, ano: int) -> tuple[int, bool] | None:
        if nivel not in _COM_SUAVIZACAO:
            return None
        sql = (
            "SELECT ano_referencia, quebra_confirmada "
            f"FROM {_VIEW_FATO[nivel]} WHERE territorio_id = ? AND ponto_candidato_quebra "
            "ORDER BY ano_referencia LIMIT 1"
        )
        linhas = self._gold.executar(sql, [territorio_id])
        if not linhas:
            return None
        candidato, confirmada = linhas[0]
        return (int(candidato), bool(confirmada)) if candidato < ano else None

    def industria_no_ano(self, ano: int) -> tuple[LinhaIndustria, ...]:
        sql = (
            "SELECT ano_alinhamento, safra, situacao_levantamento, producao_acucar_mil_t, "
            "producao_etanol_anidro_mil_l, producao_etanol_hidratado_mil_l "
            "FROM v_industria WHERE ano_alinhamento = ? AND starts_with(territorio_id, 'uf:') "
            "ORDER BY territorio_id"
        )
        return self._linhas_industria(sql, [ano])

    def industria(self, territorio_id: str) -> tuple[LinhaIndustria, ...]:
        return self._linhas_industria(_SQL_INDUSTRIA, [territorio_id])

    def _linhas_industria(self, sql: str, parametros: list) -> tuple[LinhaIndustria, ...]:
        linhas = self._gold.executar(sql, parametros)
        return tuple(
            LinhaIndustria(
                int(linha[0]),
                linha[1],
                linha[2],
                _numero(linha[3]),
                _numero(linha[4]),
                _numero(linha[5]),
            )
            for linha in linhas
        )
