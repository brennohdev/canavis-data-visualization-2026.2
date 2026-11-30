from canavis_api.aplicacao.portas import CalculoIndicadores, IndicadoresRepositorio
from canavis_api.dominio.erros import DadosIndisponiveis
from canavis_api.dominio.indicadores import FONTE_PRODUCAO


def ano_padrao(repositorio: IndicadoresRepositorio, calculo: CalculoIndicadores) -> int:
    ultimo = calculo.ultimo_ano_por_fonte(repositorio.anos_presentes()).get(FONTE_PRODUCAO)
    if ultimo is None:
        raise DadosIndisponiveis()
    return ultimo
