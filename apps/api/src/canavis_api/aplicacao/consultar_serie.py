from canavis_api.aplicacao.portas import CalculoIndicadores, IndicadoresRepositorio
from canavis_api.dominio.erros import ParametroInvalido, TerritorioNaoEncontrado
from canavis_api.dominio.indicadores import (
    SERIE_SOMENTE_UF_E_MICRORREGIAO,
    UNIDADE_SERIE,
    IndicadorSerie,
    Nivel,
    SerieIndicador,
)


class ConsultarSerie:
    def __init__(self, repositorio: IndicadoresRepositorio, calculo: CalculoIndicadores) -> None:
        self._repositorio = repositorio
        self._calculo = calculo

    def executar(
        self,
        territorio_id: str,
        indicador: IndicadorSerie,
        ano_inicial: int | None,
        ano_final: int | None,
    ) -> SerieIndicador:
        if ano_inicial is not None and ano_final is not None and ano_inicial > ano_final:
            raise ParametroInvalido("ano_inicial", "deve ser menor ou igual a «ano_final»")
        territorio = self._repositorio.territorio(territorio_id)
        if territorio is None:
            raise TerritorioNaoEncontrado(territorio_id)
        nivel = Nivel(territorio.nivel)
        if nivel is Nivel.MUNICIPIO and indicador in SERIE_SOMENTE_UF_E_MICRORREGIAO:
            raise ParametroInvalido(
                "indicador", "não existe para municípios; use uma UF ou microrregião"
            )
        pontos = self._repositorio.serie(territorio_id, nivel, indicador)
        tendencias = ()
        if nivel is not Nivel.MUNICIPIO:
            base = (
                pontos
                if indicador is IndicadorSerie.PRODUTIVIDADE_T_HA
                else self._repositorio.serie(
                    territorio_id, nivel, IndicadorSerie.PRODUTIVIDADE_T_HA
                )
            )
            tendencias = self._calculo.tendencias(
                [ponto.ano for ponto in base], [ponto.valor for ponto in base]
            )
        recorte = tuple(
            ponto
            for ponto in pontos
            if (ano_inicial is None or ponto.ano >= ano_inicial)
            and (ano_final is None or ponto.ano <= ano_final)
        )
        return SerieIndicador(
            territorio_id=territorio_id,
            indicador=indicador,
            unidade=UNIDADE_SERIE[indicador],
            pontos=recorte,
            tendencias=tendencias,
        )
