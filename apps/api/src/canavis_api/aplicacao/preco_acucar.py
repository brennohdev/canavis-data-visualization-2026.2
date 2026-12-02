from dataclasses import dataclass
from datetime import date, timedelta
from canavis_api.aplicacao.portas import MercadoRepositorio
from canavis_api.dominio.erros import MercadoIndisponivel

SERIE_ICE = "acucar_ny11_fechamento"
SERIE_PTAX = "cambio_usd_brl"
JANELA_DIAS = 150
RECUO_DIAS = 90
TOLERANCIA_DIAS = 7


@dataclass(frozen=True)
class PrecoDeReferencia:
    data: date
    ice: float
    ptax: float
    variacao_90_dias: float | None


def preco_de_referencia(mercado: MercadoRepositorio, hoje: date) -> PrecoDeReferencia | None:
    try:
        pontos = mercado.pontos((SERIE_ICE, SERIE_PTAX), hoje - timedelta(days=JANELA_DIAS), hoje)
    except MercadoIndisponivel:
        return None
    ice = {p.data: p.valor for p in pontos if p.serie_id == SERIE_ICE and p.valor > 0}
    ptax = {p.data: p.valor for p in pontos if p.serie_id == SERIE_PTAX and p.valor > 0}
    comuns = sorted(ice.keys() & ptax.keys())
    if not comuns:
        return None
    ultima = comuns[-1]
    alvo = ultima - timedelta(days=RECUO_DIAS)
    base = next(
        (d for d in reversed(comuns) if alvo - timedelta(days=TOLERANCIA_DIAS) <= d <= alvo), None
    )
    variacao = (
        None if base is None else 100 * (ice[ultima] * ptax[ultima] / (ice[base] * ptax[base]) - 1)
    )
    return PrecoDeReferencia(ultima, ice[ultima], ptax[ultima], variacao)
