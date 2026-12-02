from collections.abc import Callable
from datetime import date, timedelta

from canavis_api.aplicacao.consultar_fontes import ConsultarFontes
from canavis_api.aplicacao.consultar_municipios import ConsultarMunicipios
from canavis_api.aplicacao.consultar_panorama import ConsultarPanorama
from canavis_api.aplicacao.portas import (
    CalculoIndicadores,
    IndicadoresRepositorio,
    MercadoRepositorio,
)
from canavis_api.dominio.erros import MercadoIndisponivel, TerritorioNaoEncontrado
from canavis_api.dominio.indicadores import IndicadorSerie, Nivel, Ordem, OrdenarMunicipios
from canavis_api.dominio.insights import EngineInsights, Insight, Referencia
from canavis_api.dominio.mercado import PontoSerie

_SERIES_PRECO = ("acucar_ny11_fechamento", "cambio_usd_brl")
_PAISES = {"in": "Índia", "th": "Tailândia", "cn": "China"}
_ATRIBUTOS = {"estoque_final": "estoques finais", "exportacoes": "exportações"}
_SERIES_PSD = tuple(f"psd_{p}_{a}" for p in _PAISES for a in _ATRIBUTOS)


class ConsultarInsights:
    def __init__(
        self,
        dados: IndicadoresRepositorio,
        calculo: CalculoIndicadores,
        panorama: ConsultarPanorama,
        municipios: ConsultarMunicipios,
        fontes: ConsultarFontes,
        mercado: MercadoRepositorio,
        engine: EngineInsights,
        hoje: Callable[[], date],
    ) -> None:
        self._dados = dados
        self._calculo = calculo
        self._panorama = panorama
        self._municipios = municipios
        self._fontes = fontes
        self._mercado = mercado
        self._engine = engine
        self._hoje = hoje

    def executar(
        self,
        territorio_id: str,
        ano: int | None,
        ref: Referencia,
        meta: float | None,
        incluir_mercado: bool,
        limite: int | None = None,
    ) -> tuple[Insight, ...]:
        territorio = self._dados.territorio(territorio_id)
        if territorio is None:
            raise TerritorioNaoEncontrado(territorio_id)
        nivel = Nivel(territorio.nivel)
        panorama = self._panorama.executar(territorio_id, ano)
        ano = panorama.ano
        valores = {item.id: item.valor for item in panorama.indicadores}
        pontos = tuple(
            (p.ano, p.valor)
            for p in self._dados.serie(territorio_id, nivel, IndicadorSerie.PRODUTIVIDADE_T_HA)
            if p.ano <= ano
        )
        contexto = dict(
            territorio=territorio.nome,
            ano=ano,
            produtividade=valores.get("produtividade_ponderada"),
            area=panorama.area_colhida_ha,
            meta=meta,
            serie=pontos,
        )
        fontes = []
        ano_pam = None
        for fonte in self._fontes.gold():
            a = fonte.ultimo_ano
            if a is None:
                continue
            if fonte.fonte_id == "ibge_pam_1612":
                ano_pam = a
            rotulo = str(a)
            if fonte.fonte_id == "conab_cana":
                rotulo = f"{a}/{(a + 1) % 100:02d}"
                if fonte.rotulo_ultimo:
                    rotulo += f" ({fonte.rotulo_ultimo})"
            fontes.append((fonte.nome, a, rotulo))
        contexto["fontes"] = tuple(fontes)
        if nivel is not Nivel.MUNICIPIO and pontos:
            contexto["tendencias"] = self._calculo.tendencias(
                [a for a, _ in pontos], [v for _, v in pontos]
            )
            quebra = self._dados.quebra(territorio_id, nivel, ano)
            if quebra and ano == max(a for a, _ in pontos) and ano == ano_pam:
                contexto["quebra_ano"], contexto["quebra_confirmada"] = quebra
        if ref == "grupo" and territorio.tier is not None:
            pares = sum(
                linha.tier == territorio.tier
                and linha.quantidade_produzida_t is not None
                and linha.area_colhida_ha is not None
                for linha in self._dados.linhas(nivel, ano)
            )
            contexto.update(
                pares=pares,
                referencia=f"referência do grupo {territorio.tier}",
                desvio=valores.get("desvio_vs_grupo"),
            )
        else:
            contexto.update(
                referencia="referência ponderada da seleção",
                desvio=valores.get("desvio_vs_selecao"),
            )
        if territorio.uf == "PB":
            cobertura = self._municipios.executar(
                "PB", ano, OrdenarMunicipios.NOME, Ordem.ASC
            ).cobertura
            contexto["municipios"] = (
                cobertura.presente,
                cobertura.sem_producao,
                cobertura.suprimido,
                cobertura.sem_registro,
            )
            if nivel is not Nivel.MUNICIPIO:
                contexto["micros"] = tuple(
                    (linha.nome, linha.produtividade_t_ha)
                    for linha in self._dados.linhas(Nivel.MICRORREGIAO, ano)
                    if linha.uf == "PB" and linha.produtividade_t_ha is not None
                )
        if nivel is Nivel.UF:
            shares = (
                self._calculo.share_atr_acucar(
                    linha.producao_acucar_mil_t,
                    linha.producao_etanol_anidro_mil_l,
                    linha.producao_etanol_hidratado_mil_l,
                )
                for linha in self._dados.industria_no_ano(ano)
            )
            industria = panorama.industria
            contexto.update(
                industrial=True,
                safra=industria.safra if industria else None,
                previsao=bool(industria and industria.situacao_levantamento == "PREVISAO"),
                share=valores.get("share_atr_acucar"),
                shares_ufs=tuple(v for v in shares if v is not None),
            )
        if incluir_mercado:
            contexto.update(self._contexto_mercado(ano))
        return self._engine.avaliar(contexto, limite)

    def _contexto_mercado(self, ano: int) -> dict:
        if not self._mercado.disponivel():
            return {"fontes_fora": ("mercado",)}
        hoje = self._hoje()
        fontes_fora = []
        try:
            paises = self._mercado.pontos(_SERIES_PSD, date(ano - 1, 1, 1), date(ano, 12, 31))
        except MercadoIndisponivel:
            paises = []
            fontes_fora.append("USDA PSD")
        try:
            pontos = self._mercado.pontos(_SERIES_PRECO, hoje - timedelta(days=150), hoje)
        except MercadoIndisponivel:
            pontos = []
        ice = {p.data: p.valor for p in pontos if p.serie_id == _SERIES_PRECO[0] and p.valor > 0}
        ptax = {p.data: p.valor for p in pontos if p.serie_id == _SERIES_PRECO[1] and p.valor > 0}
        comuns = sorted(ice.keys() & ptax.keys())
        contexto = {"paises": _comparacoes_psd(paises, ano)}
        if not comuns:
            return contexto | {"fontes_fora": (*fontes_fora, "ICE/PTAX")}
        ultima = comuns[-1]
        alvo = ultima - timedelta(days=90)
        base = next((d for d in reversed(comuns) if alvo - timedelta(days=7) <= d <= alvo), None)
        if base is not None:
            delta = 100 * (ice[ultima] * ptax[ultima] / (ice[base] * ptax[base]) - 1)
            atraso = sum(
                (ultima + timedelta(days=i)).weekday() < 5
                for i in range(1, (hoje - ultima).days + 1)
            )
            contexto["mercado"] = (delta, ice[ultima], ptax[ultima], ultima.isoformat(), atraso)
        return contexto | {"fontes_fora": tuple(fontes_fora)}


def _comparacoes_psd(
    pontos: list[PontoSerie], ano: int
) -> tuple[tuple[str, str, str, float, float], ...]:
    por_safra = {(p.serie_id, p.data.year): p.valor for p in pontos}
    return tuple(
        (nome, descricao, f"{ano}/{(ano + 1) % 100:02d}", atual, anterior)
        for pais, nome in _PAISES.items()
        for atributo, descricao in _ATRIBUTOS.items()
        if (atual := por_safra.get((f"psd_{pais}_{atributo}", ano))) is not None
        and (anterior := por_safra.get((f"psd_{pais}_{atributo}", ano - 1))) is not None
    )
