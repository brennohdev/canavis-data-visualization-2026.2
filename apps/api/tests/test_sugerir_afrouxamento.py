from types import SimpleNamespace

import pytest

from canavis_api.aplicacao.sugerir_afrouxamento import SugerirAfrouxamento
from canavis_api.dominio.erros import ParametroInvalido, TerritorioNaoEncontrado
from canavis_api.dominio.indicadores import FONTE_PRODUCAO, FiltroSugerido


class MunicipiosFalso:
    def __init__(self, por_micro):
        self._por_micro = por_micro

    def executar(self, sigla_uf, ano, ordenar, ordem, microrregiao=None):
        itens = self._por_micro[microrregiao]
        return SimpleNamespace(itens=tuple(SimpleNamespace(area_colhida_ha=a) for a in itens))


class RepositorioFalso:
    def __init__(self, linhas_por_ano, anos=(2021, 2022, 2023)):
        self._linhas = linhas_por_ano
        self._anos = anos

    def anos_presentes(self):
        return tuple((FONTE_PRODUCAO, ano) for ano in self._anos)

    def linhas(self, nivel, ano):
        return tuple(SimpleNamespace(uf=uf, tier=tier) for uf, tier in self._linhas.get(ano, ()))


class InsightsFalso:
    def __init__(self, casos):
        self._casos = casos

    def executar(self, territorio, ano, ref, meta, mercado, limite):
        return tuple(SimpleNamespace(severidade=s) for s in self._casos.get((territorio, ano), ()))


def _caso(linhas=None, casos=None):
    return SugerirAfrouxamento(
        MunicipiosFalso({None: [10, 500], "11111": [10], "22222": []}),
        RepositorioFalso(linhas or {}),
        InsightsFalso(casos or {}),
    )


def test_municipios_com_resultado_nao_sugere_nada():
    resultado = _caso().municipios("PB", 2023, None, 100)
    assert resultado.resultados == 1
    assert resultado.sugestao is None


def test_municipios_sugere_a_area_minima_primeiro():
    resultado = _caso().municipios("PB", 2023, "11111", 100)
    assert resultado.resultados == 0
    assert resultado.sugestao.filtro is FiltroSugerido.AREA_MIN
    assert resultado.sugestao.resultados == 1


def test_municipios_sugere_a_microrregiao_quando_a_area_minima_nao_basta():
    resultado = _caso().municipios("PB", 2023, "22222", 100)
    assert resultado.sugestao.filtro is FiltroSugerido.MICRO
    assert resultado.sugestao.resultados == 1


def test_municipios_sem_filtro_que_resolva_nao_sugere():
    resultado = _caso().municipios("PB", 2023, None, 1000)
    assert resultado.resultados == 0
    assert resultado.sugestao.filtro is FiltroSugerido.AREA_MIN
    vazio = SugerirAfrouxamento(
        MunicipiosFalso({None: []}), RepositorioFalso({}), InsightsFalso({})
    )
    assert vazio.municipios("PB", 2023, None, 0).sugestao is None


LINHAS = {
    2023: [("PB", "media escala"), ("PE", "media escala"), ("SP", "grande escala industrial")],
    2022: [("PB", "media escala"), ("SP", "grande escala industrial")],
}


def test_panorama_com_pares_nao_sugere_nada():
    resultado = _caso(LINHAS).panorama(2023, "media")
    assert resultado.resultados == 2
    assert resultado.sugestao is None


def test_panorama_sem_o_grupo_sugere_remover_o_filtro_de_porte():
    resultado = _caso(LINHAS).panorama(2023, "pequena")
    assert resultado.resultados == 0
    assert resultado.sugestao.filtro is FiltroSugerido.TIER
    assert resultado.sugestao.valor is None
    assert resultado.sugestao.resultados == 2


def test_panorama_sem_dados_no_ano_sugere_o_ano_mais_recente_com_pares():
    resultado = _caso(LINHAS).panorama(2021, None)
    assert resultado.sugestao.filtro is FiltroSugerido.ANO
    assert resultado.sugestao.valor == "2023"
    assert resultado.sugestao.resultados == 2


def test_panorama_sem_nenhum_ano_com_pares_nao_sugere():
    assert _caso({}).panorama(2023, None).sugestao is None


def test_panorama_recusa_grupo_desconhecido():
    with pytest.raises(ParametroInvalido):
        _caso(LINHAS).panorama(2023, "gigante")


def test_prioridades_com_casos_nao_sugere_nada():
    casos = {("uf:25", 2023): ("atencao", "atencao")}
    resultado = _caso(casos=casos).prioridades("PB", 2023)
    assert resultado.resultados == 2
    assert resultado.sugestao is None


def test_prioridades_recusa_nao_conta_como_caso():
    casos = {("uf:25", 2023): ("recusa",), ("uf:25", 2022): ("atencao",)}
    resultado = _caso(casos=casos).prioridades("PB", 2023)
    assert resultado.resultados == 0
    assert resultado.sugestao.filtro is FiltroSugerido.ANO
    assert resultado.sugestao.valor == "2022"


def test_prioridades_sem_ano_com_casos_sugere_a_paraiba():
    casos = {("uf:25", 2023): ("atencao",)}
    resultado = _caso(casos=casos).prioridades("PE", 2023)
    assert resultado.sugestao.filtro is FiltroSugerido.UF
    assert resultado.sugestao.valor == "PB"


def test_prioridades_sem_saida_nao_sugere():
    assert _caso().prioridades("PB", 2023).sugestao is None


def test_prioridades_uf_inexistente():
    with pytest.raises(TerritorioNaoEncontrado):
        _caso().prioridades("ZZ", 2023)
