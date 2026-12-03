from collections.abc import Callable
from dataclasses import dataclass
from datetime import date
from canavis_api.aplicacao.ano_padrao import ano_padrao
from canavis_api.aplicacao.portas import (
    CalculoIndicadores,
    IndicadoresRepositorio,
    MercadoRepositorio,
)
from canavis_api.aplicacao.preco_acucar import PrecoDeReferencia, preco_de_referencia
from canavis_api.dominio.cenarios import (
    ANOS_DA_JANELA,
    AUMENTO_CAMBIO_ALTERNATIVO,
    LIMITES_CAMBIO,
    LIMITES_ICE,
    LIMITES_META,
    QUEDA_ICE_ALTERNATIVA,
    US_CENTAVOS_LIBRA_PARA_US_TONELADA,
    CenarioMeta,
    CenarioPreco,
    EngineCenarios,
    LeituraMeta,
    LeituraPreco,
    PontoAnual,
    Simulacao,
    reais_por_tonelada,
)
from canavis_api.dominio.erros import (
    ParametroInvalido,
    ProducaoNaoEncontrada,
    TerritorioNaoEncontrado,
)
from canavis_api.dominio.indicadores import IndicadorSerie, LinhaProducao, Nivel
from canavis_api.dominio.insights import Referencia
from canavis_api.dominio.territorio import rotulo_do_grupo, uf_por_sigla

_ROTULO_GRUPO = "média ponderada das UFs de porte parecido"
_ROTULO_SELECAO = "média ponderada das UFs com dados"


@dataclass(frozen=True)
class _Recorte:
    nome: str
    ano: int
    produtividade: float
    serie: tuple[tuple[int, float], ...]
    media_grupo: float
    media_selecao: float
    dominante: tuple[str, float]


def _validar(
    parametro: str, valor: float | None, limites: tuple[float, float], unidade: str
) -> None:
    minimo, maximo = limites
    if valor is not None and not minimo <= valor <= maximo:
        faixa = f"informe de {minimo:g} a {maximo:g} {unidade}"
        raise ParametroInvalido(parametro, faixa.replace(".", ","))


class SimularCenarios:
    def __init__(
        self,
        dados: IndicadoresRepositorio,
        calculo: CalculoIndicadores,
        mercado: MercadoRepositorio,
        engine: EngineCenarios,
        hoje: Callable[[], date],
    ) -> None:
        self._dados = dados
        self._calculo = calculo
        self._mercado = mercado
        self._engine = engine
        self._hoje = hoje

    def executar(
        self,
        sigla: str,
        ano: int | None,
        ref: Referencia,
        meta: float | None,
        cambio: float | None,
        ice: float | None,
    ) -> Simulacao:
        _validar("meta", meta, LIMITES_META, "t/ha")
        _validar("cambio", cambio, LIMITES_CAMBIO, "R$/US$")
        _validar("ice", ice, LIMITES_ICE, "US¢/lb")
        uf = uf_por_sigla(sigla)
        if uf is None:
            raise TerritorioNaoEncontrado(sigla)
        recorte, grupo = self._recorte(f"uf:{uf.cod_ibge}", uf.sigla, ano)
        metas = self._metas(recorte, ref, meta)
        preco = preco_de_referencia(self._mercado, self._hoje())
        precos = () if preco is None else self._precos(preco, cambio, ice)
        foco_meta = metas[-1] if meta is not None else metas[0]
        ativo_preco = cambio is not None or ice is not None
        foco_preco = (precos[-1 if ativo_preco else 0],) if precos else ()
        return Simulacao(
            uf=uf.sigla,
            territorio=recorte.nome,
            ano=recorte.ano,
            produtividade_t_ha=recorte.produtividade,
            grupo=grupo,
            inicio_janela=recorte.ano - ANOS_DA_JANELA + 1,
            fim_janela=recorte.ano,
            ativo=meta is not None or cambio is not None or ice is not None,
            metas=metas,
            precos=precos,
            serie=tuple(PontoAnual(ano, valor) for ano, valor in recorte.serie),
            data_preco=None if preco is None else preco.data.isoformat(),
            leitura=(foco_meta.leitura, *(item.leitura for item in foco_preco)),
        )

    def _recorte(self, territorio_id: str, sigla: str, ano: int | None) -> tuple[_Recorte, str]:
        ano = ano if ano is not None else ano_padrao(self._dados, self._calculo)
        linhas = self._dados.linhas(Nivel.UF, ano)
        alvo = next((linha for linha in linhas if linha.territorio_id == territorio_id), None)
        produtividade = (
            None
            if alvo is None
            else self._calculo.produtividade_ponderada(
                [alvo.quantidade_produzida_t], [alvo.area_colhida_ha]
            )
        )
        if alvo is None or produtividade is None:
            raise ProducaoNaoEncontrada(sigla, ano)
        if alvo.tier is None:
            raise ParametroInvalido("uf", "a UF não pertence a um grupo de porte")
        selecao = [
            linha
            for linha in linhas
            if linha.quantidade_produzida_t is not None and linha.area_colhida_ha is not None
        ]
        grupo = [linha for linha in selecao if linha.tier == alvo.tier]
        inicio = ano - ANOS_DA_JANELA + 1
        serie = tuple(
            (ponto.ano, ponto.valor)
            for ponto in self._dados.serie(
                territorio_id, Nivel.UF, IndicadorSerie.PRODUTIVIDADE_T_HA
            )
            if inicio <= ponto.ano <= ano and ponto.valor is not None
        )
        maior = max(selecao, key=lambda linha: linha.quantidade_produzida_t or 0)
        total = sum(linha.quantidade_produzida_t or 0 for linha in selecao)
        recorte = _Recorte(
            nome=alvo.nome,
            ano=ano,
            produtividade=produtividade,
            serie=serie,
            media_grupo=self._ponderada(grupo, sigla, ano),
            media_selecao=self._ponderada(selecao, sigla, ano),
            dominante=(maior.nome, 100 * (maior.quantidade_produzida_t or 0) / total),
        )
        return recorte, rotulo_do_grupo(alvo.tier)

    def _ponderada(self, linhas: list[LinhaProducao], sigla: str, ano: int) -> float:
        valor = self._calculo.produtividade_ponderada(
            [linha.quantidade_produzida_t for linha in linhas],
            [linha.area_colhida_ha for linha in linhas],
        )
        if valor is None:
            raise ProducaoNaoEncontrada(sigla, ano)
        return valor

    def _metas(
        self, recorte: _Recorte, ref: Referencia, informada: float | None
    ) -> tuple[CenarioMeta, ...]:
        grupo = (_ROTULO_GRUPO, recorte.media_grupo, None)
        selecao = (_ROTULO_SELECAO, recorte.media_selecao, recorte.dominante)
        ano_maximo, maximo = max(recorte.serie, key=lambda par: par[1], default=(recorte.ano, 0.0))
        inicio = min((a for a, _ in recorte.serie), default=recorte.ano)
        pico = (f"máximo da própria série, {inicio}–{recorte.ano}", maximo, None)
        propostas = [
            ("base", *(grupo if ref == "grupo" else selecao)),
            ("alt1", *(selecao if ref == "grupo" else grupo)),
            ("alt2", *pico),
        ]
        if informada is not None:
            propostas.append(("ativo", "meta informada", informada, None))
        return tuple(
            self._cenario_meta(recorte, id_, rotulo, valor, dominante, inicio, ano_maximo, maximo)
            for id_, rotulo, valor, dominante in propostas
        )

    def _cenario_meta(
        self,
        recorte: _Recorte,
        id_: str,
        rotulo: str,
        meta: float,
        dominante: tuple[str, float] | None,
        inicio: int,
        ano_maximo: int,
        maximo: float,
    ) -> CenarioMeta:
        atingidos = sum(valor >= meta for _, valor in recorte.serie)
        leitura = self._engine.ler_meta(
            LeituraMeta(
                territorio=recorte.nome,
                ano=recorte.ano,
                produtividade=recorte.produtividade,
                meta=meta,
                rotulo=rotulo,
                anos_atingidos=atingidos,
                anos_total=len(recorte.serie),
                inicio=inicio,
                fim=recorte.ano,
                maximo=maximo,
                ano_maximo=ano_maximo,
                dominante=dominante,
            )
        )
        distancia = recorte.produtividade - meta
        return CenarioMeta(
            id=id_,
            rotulo=rotulo,
            meta_t_ha=meta,
            distancia_t_ha=distancia,
            distancia_pct=100 * distancia / meta,
            anos_atingidos=atingidos,
            anos_total=len(recorte.serie),
            leitura=leitura,
        )

    def _precos(
        self, preco: PrecoDeReferencia, cambio: float | None, ice: float | None
    ) -> tuple[CenarioPreco, ...]:
        base = reais_por_tonelada(preco.ice, preco.ptax)
        aumento = round(100 * AUMENTO_CAMBIO_ALTERNATIVO)
        queda = round(100 * QUEDA_ICE_ALTERNATIVA)
        propostas = [
            ("base", "base", preco.ice, preco.ptax),
            (
                "alt1",
                f"câmbio +{aumento}%",
                preco.ice,
                preco.ptax * (1 + AUMENTO_CAMBIO_ALTERNATIVO),
            ),
            ("alt2", f"ICE −{queda}%", preco.ice * (1 - QUEDA_ICE_ALTERNATIVA), preco.ptax),
        ]
        if cambio is not None or ice is not None:
            propostas.append(
                (
                    "ativo",
                    "valores informados",
                    preco.ice if ice is None else ice,
                    preco.ptax if cambio is None else cambio,
                )
            )
        return tuple(
            self._cenario_preco(preco, base, id_, rotulo, valor_ice, valor_cambio)
            for id_, rotulo, valor_ice, valor_cambio in propostas
        )

    def _cenario_preco(
        self,
        preco: PrecoDeReferencia,
        base: float,
        id_: str,
        rotulo: str,
        ice: float,
        cambio: float,
    ) -> CenarioPreco:
        reais = reais_por_tonelada(ice, cambio)
        eh_base = id_ == "base"
        variacao_90 = preco.variacao_90_dias if eh_base else None
        leitura = self._engine.ler_preco(
            LeituraPreco(
                rotulo=rotulo,
                ice=ice,
                cambio=cambio,
                reais_por_t=reais,
                base_reais_por_t=None if eh_base else base,
                data=preco.data.strftime("%d/%m/%Y"),
                variacao_90_dias=variacao_90,
            )
        )
        return CenarioPreco(
            id=id_,
            rotulo=rotulo,
            ice_us_centavos_lb=ice,
            cambio_reais_por_us=cambio,
            us_por_t=ice * US_CENTAVOS_LIBRA_PARA_US_TONELADA,
            reais_por_t=reais,
            variacao_base_pct=None if eh_base else 100 * (reais / base - 1),
            variacao_90_dias_pct=variacao_90,
            leitura=leitura,
        )
