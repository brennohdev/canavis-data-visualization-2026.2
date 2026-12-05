from canavis_api.aplicacao.ano_padrao import ano_padrao
from canavis_api.aplicacao.portas import (
    CalculoIndicadores,
    CatalogoRepositorio,
    IndicadoresRepositorio,
)
from canavis_api.dominio.erros import TerritorioNaoEncontrado
from canavis_api.dominio.indicadores import (
    IndicadorValor,
    IndustriaPanorama,
    LinhaProducao,
    Nivel,
    Panorama,
)


class ConsultarPanorama:
    def __init__(
        self,
        repositorio: IndicadoresRepositorio,
        calculo: CalculoIndicadores,
        catalogo: CatalogoRepositorio,
    ) -> None:
        self._repositorio = repositorio
        self._calculo = calculo
        self._catalogo = catalogo

    def executar(self, territorio_id: str, ano: int | None) -> Panorama:
        territorio = self._repositorio.territorio(territorio_id)
        if territorio is None:
            raise TerritorioNaoEncontrado(territorio_id)
        nivel = Nivel(territorio.nivel)
        ano = ano if ano is not None else ano_padrao(self._repositorio, self._calculo)
        linhas = self._repositorio.linhas(nivel, ano)
        alvo = next(linha for linha in linhas if linha.territorio_id == territorio_id)
        selecao = [
            linha
            for linha in linhas
            if linha.quantidade_produzida_t is not None and linha.area_colhida_ha is not None
        ]
        valores = self._valores_producao(alvo, selecao)
        industria = None
        if nivel is Nivel.UF:
            industria = self._industria(territorio_id, ano, valores)
            valores.update(self._valores_grupo(alvo, selecao, valores["produtividade_ponderada"]))
        if nivel is Nivel.MUNICIPIO:
            valores["participacao_municipio_area_pb"] = self._participacao_area_uf(alvo, ano)
        catalogo = self._catalogo.carregar()
        indicadores = tuple(
            IndicadorValor(item.id, item.nome, item.unidade, item.sentido, valores[item.id])
            for item in catalogo.indicadores
            if nivel.value in item.niveis and item.id in valores
        )
        return Panorama(
            territorio_id=territorio_id,
            ano=ano,
            situacao=alvo.situacao,
            quantidade_produzida_t=alvo.quantidade_produzida_t,
            area_colhida_ha=alvo.area_colhida_ha,
            industria=None if industria is None else IndustriaPanorama(industria[0], industria[1]),
            indicadores=indicadores,
        )

    def _valores_producao(
        self, alvo: LinhaProducao, selecao: list[LinhaProducao]
    ) -> dict[str, float | None]:
        quantidades = [linha.quantidade_produzida_t for linha in selecao]
        areas = [linha.area_colhida_ha for linha in selecao]
        produtividade = self._calculo.produtividade_ponderada(
            [alvo.quantidade_produzida_t], [alvo.area_colhida_ha]
        )
        total = sum(q for q in quantidades if q is not None) if quantidades else None
        return {
            "produtividade_ponderada": produtividade,
            "participacao_regional": self._calculo.participacao(alvo.quantidade_produzida_t, total),
            "desvio_vs_selecao": self._calculo.desvio_vs_selecao(produtividade, quantidades, areas),
            "nivel_suavizado": alvo.nivel_suavizado_t_ha,
            "oscilacao": alvo.oscilacao_t_ha,
        }

    def _valores_grupo(
        self, alvo: LinhaProducao, selecao: list[LinhaProducao], produtividade: float | None
    ) -> dict[str, float | None]:
        grupo = [linha for linha in selecao if linha.tier == alvo.tier]
        return {
            "desvio_vs_grupo": self._calculo.desvio_vs_grupo(
                produtividade,
                alvo.tier,
                [linha.quantidade_produzida_t for linha in grupo],
                [linha.area_colhida_ha for linha in grupo],
            )
        }

    def _industria(
        self, territorio_id: str, ano: int, valores: dict[str, float | None]
    ) -> tuple[str, str | None] | None:
        linha = next(
            (item for item in self._repositorio.industria(territorio_id) if item.ano == ano), None
        )
        if linha is None:
            return None
        args = (
            linha.producao_acucar_mil_t,
            linha.producao_etanol_anidro_mil_l,
            linha.producao_etanol_hidratado_mil_l,
        )
        valores["share_atr_acucar"] = self._calculo.share_atr_acucar(*args)
        valores["share_atr_etanol"] = self._calculo.share_atr_etanol(*args)
        return linha.safra, linha.situacao_levantamento

    def _participacao_area_uf(self, alvo: LinhaProducao, ano: int) -> float | None:
        uf = next(
            (linha for linha in self._repositorio.linhas(Nivel.UF, ano) if linha.uf == alvo.uf),
            None,
        )
        if uf is None:
            return None
        return self._calculo.participacao(alvo.area_colhida_ha, uf.area_colhida_ha)
