from canavis_api.aplicacao.consultar_insights import ConsultarInsights
from canavis_api.aplicacao.consultar_municipios import ConsultarMunicipios
from canavis_api.aplicacao.portas import IndicadoresRepositorio
from canavis_api.dominio.erros import ParametroInvalido, TerritorioNaoEncontrado
from canavis_api.dominio.indicadores import (
    FONTE_PRODUCAO,
    FiltroSugerido,
    Nivel,
    Ordem,
    OrdenarMunicipios,
    Sugestao,
    SugestaoFiltro,
)
from canavis_api.dominio.territorio import tier_do_grupo, uf_por_sigla

UF_DE_REFERENCIA = "PB"
LIMITE_DE_CASOS = 3


class SugerirAfrouxamento:
    def __init__(
        self,
        municipios: ConsultarMunicipios,
        repositorio: IndicadoresRepositorio,
        insights: ConsultarInsights,
    ) -> None:
        self._municipios = municipios
        self._repositorio = repositorio
        self._insights = insights

    def municipios(
        self, sigla_uf: str, ano: int | None, microrregiao: str | None, area_min: float
    ) -> Sugestao:
        resultados = self._contar_municipios(sigla_uf, ano, microrregiao, area_min)
        if resultados > 0:
            return Sugestao(resultados, None)
        if area_min > 0:
            achados = self._contar_municipios(sigla_uf, ano, microrregiao, 0.0)
            if achados > 0:
                return Sugestao(0, SugestaoFiltro(FiltroSugerido.AREA_MIN, achados))
        if microrregiao is not None:
            achados = self._contar_municipios(sigla_uf, ano, None, area_min)
            if achados > 0:
                return Sugestao(0, SugestaoFiltro(FiltroSugerido.MICRO, achados))
        return Sugestao(0, None)

    def panorama(self, ano: int, grupo: str | None) -> Sugestao:
        tier = None if grupo is None else tier_do_grupo(grupo)
        if grupo is not None and tier is None:
            raise ParametroInvalido("tier", "grupo desconhecido")
        resultados = self._contar_pares(ano, tier)
        if resultados > 0:
            return Sugestao(resultados, None)
        if tier is not None:
            achados = self._contar_pares(ano, None)
            if achados > 0:
                return Sugestao(0, SugestaoFiltro(FiltroSugerido.TIER, achados))
        for outro in self._anos():
            achados = self._contar_pares(outro, tier)
            if outro != ano and achados > 0:
                return Sugestao(0, SugestaoFiltro(FiltroSugerido.ANO, achados, str(outro)))
        return Sugestao(0, None)

    def prioridades(self, sigla_uf: str, ano: int) -> Sugestao:
        if uf_por_sigla(sigla_uf) is None:
            raise TerritorioNaoEncontrado(sigla_uf.strip().upper())
        resultados = self._contar_casos(sigla_uf, ano)
        if resultados > 0:
            return Sugestao(resultados, None)
        for outro in self._anos():
            achados = self._contar_casos(sigla_uf, outro)
            if outro != ano and achados > 0:
                return Sugestao(0, SugestaoFiltro(FiltroSugerido.ANO, achados, str(outro)))
        if sigla_uf.strip().upper() != UF_DE_REFERENCIA:
            achados = self._contar_casos(UF_DE_REFERENCIA, ano)
            if achados > 0:
                return Sugestao(0, SugestaoFiltro(FiltroSugerido.UF, achados, UF_DE_REFERENCIA))
        return Sugestao(0, None)

    def _anos(self) -> list[int]:
        anos = {ano for fonte, ano in self._repositorio.anos_presentes() if fonte == FONTE_PRODUCAO}
        return sorted(anos, reverse=True)

    def _contar_municipios(
        self, sigla_uf: str, ano: int | None, microrregiao: str | None, area_min: float
    ) -> int:
        itens = self._municipios.executar(
            sigla_uf, ano, OrdenarMunicipios.NOME, Ordem.ASC, microrregiao
        ).itens
        return sum(1 for item in itens if (item.area_colhida_ha or 0) >= area_min)

    def _contar_pares(self, ano: int, tier: str | None) -> int:
        linhas = self._repositorio.linhas(Nivel.UF, ano)
        grupo = tier or next((linha.tier for linha in linhas if linha.uf == UF_DE_REFERENCIA), None)
        if grupo is None:
            return 0
        return sum(1 for linha in linhas if linha.tier == grupo)

    def _contar_casos(self, sigla_uf: str, ano: int) -> int:
        alvo = uf_por_sigla(sigla_uf)
        if alvo is None:
            return 0
        itens = self._insights.executar(
            f"uf:{alvo.cod_ibge}", ano, "grupo", None, True, LIMITE_DE_CASOS
        )
        return sum(1 for item in itens if item.severidade != "recusa")
