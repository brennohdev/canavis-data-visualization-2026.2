from pathlib import Path

import pytest

from canavis_api.adaptadores.calculo_canavis import CalculoCanavis
from canavis_api.adaptadores.catalogo_yaml import CatalogoYaml
from canavis_api.dominio.erros import DadosIndisponiveis

RAIZ = Path(__file__).resolve().parents[3]
calculo = CalculoCanavis()


def test_na_e_nan_viram_none():
    assert calculo.produtividade_ponderada([None], [1.0]) is None
    assert calculo.produtividade_ponderada([1.0], [0.0]) is None
    assert calculo.participacao(1.0, 0.0) is None
    assert calculo.participacao(float("nan"), 10.0) is None
    assert calculo.desvio_vs_grupo(10.0, None, [1.0], [1.0]) is None
    assert calculo.share_atr_acucar(None, 1.0, 1.0) is None


def test_ultimo_ano_por_fonte():
    presentes = (("a", 2001), ("a", 2003), ("b", 2010))
    assert calculo.ultimo_ano_por_fonte(presentes) == {"a": 2003, "b": 2010}
    assert calculo.ultimo_ano_por_fonte(()) == {}


def test_produtividade_e_participacao():
    assert calculo.produtividade_ponderada([10.0, 30.0], [1.0, 3.0]) == pytest.approx(10.0)
    assert calculo.participacao(1.0, 4.0) == pytest.approx(25.0)
    assert calculo.desvio_vs_selecao(12.0, [10.0], [1.0]) == pytest.approx(20.0)


def test_share_atr_soma_cem():
    acucar = calculo.share_atr_acucar(100.0, 50.0, 50.0)
    etanol = calculo.share_atr_etanol(100.0, 50.0, 50.0)
    assert acucar + etanol == pytest.approx(100.0)


def test_tendencias_linear_sem_nan():
    anos = list(range(2000, 2021))
    resultado = calculo.tendencias(anos, [2.0 * (a - 2000) for a in anos])
    assert len(resultado) == 6
    dez = next(t for t in resultado if t.janela == 10 and not t.sem_ultimo_ano)
    assert dez.inclinacao_t_ha_ano == pytest.approx(2.0)
    assert dez.classe == "sobe" and dez.n == 10
    curta = calculo.tendencias([2000, 2001], [1.0, 2.0])[0]
    assert curta.inclinacao_t_ha_ano is None and curta.ano_inicial == 2000


def test_catalogo_yaml():
    metodologia = CatalogoYaml(RAIZ / "config" / "indicadores.yaml").carregar()
    assert metodologia.versao == 1
    assert {p.id for p in metodologia.parametros} >= {"fator_atr_acucar"}
    ids = {i.id for i in metodologia.indicadores}
    assert "produtividade_ponderada" in ids
    produtividade = next(i for i in metodologia.indicadores if i.id == "produtividade_ponderada")
    assert produtividade.niveis == ("uf", "microrregiao", "municipio")
    assert produtividade.ultimo_ano == 2023


def test_catalogo_ausente_ou_invalido(tmp_path):
    with pytest.raises(DadosIndisponiveis):
        CatalogoYaml(tmp_path / "nao-existe.yaml").carregar()
    ruim = tmp_path / "ruim.yaml"
    ruim.write_text("versao: 1\n")
    with pytest.raises(DadosIndisponiveis):
        CatalogoYaml(ruim).carregar()
