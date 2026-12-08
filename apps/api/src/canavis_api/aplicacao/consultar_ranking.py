from collections.abc import Callable

from canavis_api.aplicacao.ano_padrao import ano_padrao
from canavis_api.aplicacao.portas import CalculoIndicadores, IndicadoresRepositorio
from canavis_api.dominio.erros import ParametroInvalido, TerritorioNaoEncontrado
from canavis_api.dominio.indicadores import (
    IndicadorRanking,
    ItemRanking,
    LinhaProducao,
    Nivel,
    Ordem,
    Ranking,
)
from canavis_api.dominio.territorio import uf_por_sigla


class ConsultarRanking:
    def __init__(
        self,
        repositorio: IndicadoresRepositorio,
        calculo: CalculoIndicadores,
        minimo_produtores: Callable[[], int],
    ) -> None:
        self._repositorio = repositorio
        self._calculo = calculo
        self._minimo_produtores = minimo_produtores

    def executar(
        self,
        nivel: Nivel,
        indicador: IndicadorRanking,
        ano: int | None,
        sigla_uf: str | None,
        ordem: Ordem,
        limite: int,
    ) -> Ranking:
        if sigla_uf is not None and nivel is Nivel.UF:
            raise ParametroInvalido("uf", "só vale para microrregião e município")
        if sigla_uf is not None and uf_por_sigla(sigla_uf) is None:
            raise TerritorioNaoEncontrado(sigla_uf.strip().upper())
        ano = ano if ano is not None else ano_padrao(self._repositorio, self._calculo)
        linhas = self._repositorio.linhas(nivel, ano)
        selecao = [
            linha for linha in linhas if sigla_uf is None or linha.uf == sigla_uf.strip().upper()
        ]
        if nivel is Nivel.MUNICIPIO:
            produtores = sum(
                linha.situacao == "presente" and (linha.quantidade_produzida_t or 0) > 0
                for linha in selecao
            )
            if produtores < self._minimo_produtores():
                return Ranking(nivel, indicador, ano, (), "base_insuficiente")
        valores = self._valores(linhas, indicador)
        completas = [
            linha
            for linha in linhas
            if linha.quantidade_produzida_t is not None and linha.area_colhida_ha is not None
        ]
        referencia_produtividade = (
            self._calculo.produtividade_ponderada(
                [linha.quantidade_produzida_t for linha in completas],
                [linha.area_colhida_ha for linha in completas],
            )
            if nivel is Nivel.UF and indicador is IndicadorRanking.PRODUTIVIDADE_PONDERADA
            else None
        )
        itens = [(linha, valores[linha.territorio_id]) for linha in selecao]
        com_valor = [par for par in itens if par[1] is not None]
        sem_valor = [par for par in itens if par[1] is None]
        com_valor.sort(key=lambda par: par[1], reverse=ordem is Ordem.DESC)
        escolhidos = (com_valor + sem_valor)[:limite]
        return Ranking(
            nivel=nivel,
            indicador=indicador,
            ano=ano,
            itens=tuple(
                ItemRanking(
                    posicao=posicao if valor is not None else None,
                    territorio_id=linha.territorio_id,
                    nome=linha.nome,
                    valor=valor,
                    situacao=linha.situacao,
                )
                for posicao, (linha, valor) in enumerate(escolhidos, start=1)
            ),
            referencia_produtividade_t_ha=referencia_produtividade,
        )

    def _valores(
        self, linhas: tuple[LinhaProducao, ...], indicador: IndicadorRanking
    ) -> dict[str, float | None]:
        completas = [
            linha
            for linha in linhas
            if linha.quantidade_produzida_t is not None and linha.area_colhida_ha is not None
        ]
        quantidades = [linha.quantidade_produzida_t for linha in completas]
        areas = [linha.area_colhida_ha for linha in completas]
        total = sum(quantidades) if quantidades else None
        return {
            linha.territorio_id: self._valor(linha, indicador, quantidades, areas, total, completas)
            for linha in linhas
        }

    def _valor(
        self,
        linha: LinhaProducao,
        indicador: IndicadorRanking,
        quantidades: list[float | None],
        areas: list[float | None],
        total: float | None,
        completas: list[LinhaProducao],
    ) -> float | None:
        if indicador is IndicadorRanking.QUANTIDADE_PRODUZIDA_T:
            return linha.quantidade_produzida_t
        if indicador is IndicadorRanking.AREA_COLHIDA_HA:
            return linha.area_colhida_ha
        if indicador is IndicadorRanking.PARTICIPACAO_REGIONAL:
            return self._calculo.participacao(linha.quantidade_produzida_t, total)
        produtividade = self._calculo.produtividade_ponderada(
            [linha.quantidade_produzida_t], [linha.area_colhida_ha]
        )
        if indicador is IndicadorRanking.DESVIO_VS_SELECAO:
            return self._calculo.desvio_vs_selecao(produtividade, quantidades, areas)
        if indicador is IndicadorRanking.DESVIO_VS_GRUPO:
            grupo = [outra for outra in completas if outra.tier == linha.tier]
            return self._calculo.desvio_vs_grupo(
                produtividade,
                linha.tier,
                [outra.quantidade_produzida_t for outra in grupo],
                [outra.area_colhida_ha for outra in grupo],
            )
        return produtividade
