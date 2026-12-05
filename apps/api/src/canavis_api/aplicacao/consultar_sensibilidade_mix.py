from canavis_api.aplicacao.portas import (
    CalculoIndicadores,
    IndicadoresRepositorio,
    MercadoRepositorio,
)
from canavis_api.dominio.erros import MercadoIndisponivel, TerritorioNaoEncontrado
from canavis_api.dominio.indicadores import SafraSensibilidade, SensibilidadeMix
from canavis_api.dominio.mercado import SERIES_ACUCAR_MENSAL_ALTERNATIVA, SERIES_CAMBIO
from canavis_api.dominio.territorio import uf_por_sigla

SERIE_PRECO = SERIES_ACUCAR_MENSAL_ALTERNATIVA[0]
SERIE_CAMBIO = SERIES_CAMBIO[0]
FONTE_PRECO = "worldbank"
FONTE_CAMBIO = "bcb_sgs"


class ConsultarSensibilidadeMix:
    def __init__(
        self,
        repositorio: IndicadoresRepositorio,
        calculo: CalculoIndicadores,
        mercado: MercadoRepositorio,
    ) -> None:
        self._repositorio = repositorio
        self._calculo = calculo
        self._mercado = mercado

    def executar(self, sigla_uf: str) -> SensibilidadeMix:
        uf = uf_por_sigla(sigla_uf)
        if uf is None:
            raise TerritorioNaoEncontrado(sigla_uf.strip().upper())
        linhas = self._repositorio.industria(f"uf:{uf.cod_ibge}")
        shares = {}
        safras = {}
        for linha in linhas:
            share = self._calculo.share_atr_acucar(
                linha.producao_acucar_mil_t,
                linha.producao_etanol_anidro_mil_l,
                linha.producao_etanol_hidratado_mil_l,
            )
            if share is not None:
                shares[linha.ano] = share
                safras[linha.ano] = linha.safra
        vazio = SensibilidadeMix(
            uf.sigla, "mercado_indisponivel", FONTE_PRECO, FONTE_CAMBIO, (), ()
        )
        try:
            pontos = self._mercado.pontos((SERIE_PRECO, SERIE_CAMBIO), None, None)
        except MercadoIndisponivel:
            return vazio
        preco = [(p.data, p.valor) for p in pontos if p.serie_id == SERIE_PRECO]
        cambio = [(p.data, p.valor) for p in pontos if p.serie_id == SERIE_CAMBIO]
        if not preco or not cambio:
            return vazio
        calculado = self._calculo.sensibilidade_share_preco(shares, preco, cambio)
        leituras = calculado.leituras
        status = "ok" if any(item.status == "ok" for item in leituras) else "dados_insuficientes"
        return SensibilidadeMix(
            uf=uf.sigla,
            status=status,
            fonte_preco=FONTE_PRECO,
            fonte_cambio=FONTE_CAMBIO,
            safras=tuple(
                SafraSensibilidade(ano, safras[ano], share, reais)
                for ano, share, reais in calculado.safras
            ),
            leituras=leituras,
            faixa=calculado.faixa,
        )
