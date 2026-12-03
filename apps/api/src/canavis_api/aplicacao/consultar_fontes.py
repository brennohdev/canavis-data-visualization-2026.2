from collections.abc import Callable
from datetime import date

from canavis_api.aplicacao.portas import (
    CalculoIndicadores,
    CatalogoRepositorio,
    IndicadoresRepositorio,
    MercadoRepositorio,
)
from canavis_api.dominio.erros import DadosIndisponiveis, MercadoIndisponivel
from canavis_api.dominio.indicadores import FonteDados, FonteGold
from canavis_api.dominio.mercado import FONTES_MERCADO, FonteMercado

ROTULO_PREVISAO = "estimativa"
SITUACAO_PREVISAO = "PREVISAO"


class ConsultarFontes:
    def __init__(
        self,
        repositorio: IndicadoresRepositorio,
        calculo: CalculoIndicadores,
        mercado: MercadoRepositorio,
        relogio: Callable[[], date],
        catalogo: CatalogoRepositorio | None = None,
    ) -> None:
        self._repositorio = repositorio
        self._calculo = calculo
        self._mercado = mercado
        self._relogio = relogio
        self._catalogo = catalogo

    def gold(self) -> tuple[FonteDados, ...]:
        presentes = self._repositorio.anos_presentes()
        ultimos = self._calculo.ultimo_ano_por_fonte(presentes)
        nomes = self._nomes()
        return tuple(
            self._fonte_gold(fonte, presentes, ultimos.get(fonte.fonte_id), nomes)
            for fonte in self._repositorio.fontes_gold()
        )

    def executar(self) -> tuple[FonteDados, ...]:
        return self.gold() + self._externas()

    def _nomes(self) -> dict[str, str]:
        if self._catalogo is None:
            return {}
        try:
            notas = self._catalogo.carregar().notas_fontes
        except DadosIndisponiveis:
            return {}
        return {nota.fonte_id: nota.nome for nota in notas if nota.nome}

    def _defasagem(self, ultimo_ano: int | None) -> int | None:
        return None if ultimo_ano is None else self._relogio().year - ultimo_ano

    def _fonte_gold(
        self,
        fonte: FonteGold,
        presentes: tuple[tuple[str, int], ...],
        ultimo_ano: int | None,
        nomes: dict[str, str],
    ) -> FonteDados:
        anos = [ano for fonte_id, ano in presentes if fonte_id == fonte.fonte_id]
        situacao = self._repositorio.situacao_ultimo_levantamento(fonte.fonte_id)
        return FonteDados(
            fonte_id=fonte.fonte_id,
            nome=nomes.get(fonte.fonte_id, fonte.nome),
            tipo="gold",
            periodicidade=fonte.periodicidade,
            primeiro_ano=min(anos) if anos else None,
            ultimo_ano=ultimo_ano,
            rotulo_ultimo=ROTULO_PREVISAO if situacao == SITUACAO_PREVISAO else None,
            defasagem_anos=self._defasagem(ultimo_ano),
            defasagem_dias=None,
            coletado_em=None,
            dado_ate=None,
            status="ok" if ultimo_ano is not None else "ausente",
            url=fonte.url,
            licenca=None,
        )

    def _externas(self) -> tuple[FonteDados, ...]:
        try:
            fontes = self._mercado.fontes(FONTES_MERCADO)
        except MercadoIndisponivel:
            return ()
        return tuple(self._fonte_externa(fonte) for fonte in fontes)

    def _fonte_externa(self, fonte: FonteMercado) -> FonteDados:
        ultimo_ano = (
            int(fonte.dado_ate[:4]) if fonte.dado_ate and fonte.dado_ate[:4].isdigit() else None
        )
        return FonteDados(
            fonte_id=fonte.fonte_id,
            nome=fonte.nome,
            tipo="externa",
            periodicidade=None,
            primeiro_ano=None,
            ultimo_ano=ultimo_ano,
            rotulo_ultimo=None,
            defasagem_anos=self._defasagem(ultimo_ano),
            defasagem_dias=fonte.defasagem_dias,
            coletado_em=fonte.coletado_em,
            dado_ate=fonte.dado_ate,
            status=fonte.status,
            url=fonte.url,
            licenca=fonte.licenca,
            nao_oficial=fonte.nao_oficial,
        )
