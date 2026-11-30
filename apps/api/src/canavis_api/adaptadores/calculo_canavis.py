import pandas as pd

from canavis.domain import cobertura, indicators, tendencia
from canavis_api.dominio.indicadores import Tendencia


def _numero(valor) -> float | None:
    if valor is None or bool(pd.isna(valor)):
        return None
    return float(valor)


def _inteiro(valor) -> int | None:
    numero = _numero(valor)
    return None if numero is None else int(numero)


class CalculoCanavis:
    def ultimo_ano_por_fonte(self, anos_presentes: tuple[tuple[str, int], ...]) -> dict[str, int]:
        matriz = pd.DataFrame(
            {
                "fonte_id": [fonte for fonte, _ in anos_presentes],
                "ano_referencia": [ano for _, ano in anos_presentes],
                "situacao": ["presente"] * len(anos_presentes),
            }
        )
        if matriz.empty:
            return {}
        return cobertura.ultimo_ano_por_fonte(matriz)

    def produtividade_ponderada(
        self, quantidades: list[float | None], areas: list[float | None]
    ) -> float | None:
        return _numero(indicators.produtividade_ponderada(quantidades, areas))

    def participacao(self, valor: float | None, total: float | None) -> float | None:
        return _numero(indicators.participacao(valor, total))

    def desvio_vs_selecao(
        self,
        produtividade: float | None,
        quantidades: list[float | None],
        areas: list[float | None],
    ) -> float | None:
        return _numero(indicators.desvio_vs_selecao(produtividade, quantidades, areas))

    def desvio_vs_grupo(
        self,
        produtividade: float | None,
        tier: str | None,
        quantidades: list[float | None],
        areas: list[float | None],
    ) -> float | None:
        return _numero(indicators.desvio_vs_grupo(produtividade, tier, quantidades, areas))

    def share_atr_acucar(
        self, acucar_mil_t: float | None, anidro_mil_l: float | None, hidratado_mil_l: float | None
    ) -> float | None:
        return _numero(indicators.share_atr_acucar(acucar_mil_t, anidro_mil_l, hidratado_mil_l))

    def share_atr_etanol(
        self, acucar_mil_t: float | None, anidro_mil_l: float | None, hidratado_mil_l: float | None
    ) -> float | None:
        return _numero(indicators.share_atr_etanol(acucar_mil_t, anidro_mil_l, hidratado_mil_l))

    def atr_acucar_kg(self, acucar_mil_t: float | None) -> float | None:
        return _numero(indicators.atr_equivalente_acucar(acucar_mil_t))

    def atr_etanol_kg(
        self, anidro_mil_l: float | None, hidratado_mil_l: float | None
    ) -> float | None:
        return _numero(indicators.atr_equivalente_etanol(anidro_mil_l, hidratado_mil_l))

    def tendencias(self, anos: list[int], valores: list[float | None]) -> tuple[Tendencia, ...]:
        resultado = tendencia.tendencia_por_janelas(anos, valores)
        return tuple(
            Tendencia(
                janela=janela,
                sem_ultimo_ano=sem_ultimo,
                inclinacao_t_ha_ano=_numero(item["inclinacao_t_ha_ano"]),
                erro_padrao=_numero(item["erro_padrao"]),
                ic95_inferior=_numero(item["ic95_inferior"]),
                ic95_superior=_numero(item["ic95_superior"]),
                n=int(item["n"]),
                ano_inicial=_inteiro(item["ano_inicial"]),
                ano_final=_inteiro(item["ano_final"]),
                classe=item["classe"],
                status=item["status"],
            )
            for (janela, sem_ultimo), item in resultado.items()
        )
