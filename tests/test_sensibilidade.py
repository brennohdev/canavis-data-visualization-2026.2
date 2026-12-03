import numpy as np
import pandas as pd
import pytest
from canavis.domain import indicators, sensibilidade

INDUSTRIA = "data/processed/fato_industria.parquet"
PRECO = "data/external/worldbank.parquet"
CAMBIO = "data/external/bcb_sgs.parquet"


@pytest.fixture(scope="module")
def entradas():
    industria = pd.read_parquet(INDUSTRIA)
    pb = industria[industria["uf"] == "PB"]
    shares = {
        int(ano): float(indicators.share_atr_acucar(a, b, c))
        for ano, a, b, c in zip(
            pb["ano_alinhamento"],
            pb["producao_acucar_mil_t"],
            pb["producao_etanol_anidro_mil_l"],
            pb["producao_etanol_hidratado_mil_l"],
        )
    }
    preco = pd.read_parquet(PRECO)
    preco = preco[preco["serie_id"] == "acucar_mundo_wb"].set_index("data")["valor"]
    cambio = pd.read_parquet(CAMBIO).set_index("data")["valor"]
    return shares, preco, cambio


@pytest.fixture(scope="module")
def resultado(entradas):
    return sensibilidade.sensibilidade_share_preco(*entradas)


def _leitura(resultado, base, janela):
    return next(
        item
        for item in resultado["leituras"]
        if item["base"] == base and item["janela_preco"] == janela
    )


def test_spearman_conhecido_e_com_empates():
    x = np.array([1.0, 2.0, 3.0, 4.0, 5.0])
    assert sensibilidade.spearman(x, x**3) == pytest.approx(1.0)
    assert sensibilidade.spearman(x, -x) == pytest.approx(-1.0)
    assert sensibilidade.spearman(x, np.array([1.0, 1.0, 2.0, 2.0, 3.0])) == pytest.approx(
        0.9486833, abs=1e-6
    )


def test_inclinacao_ols_recupera_reta_exata():
    x = np.arange(10, dtype=float)
    assert sensibilidade.inclinacao_ols(x, 3 * x + 2) == pytest.approx(3.0)


def test_semente_fixa_reproduz_o_mesmo_intervalo():
    gerador = np.random.default_rng(7)
    x = gerador.normal(size=20)
    y = 0.5 * x + gerador.normal(size=20)
    um = sensibilidade.sensibilidade(x, y)
    outro = sensibilidade.sensibilidade(x, y)
    assert um == outro
    diferente = sensibilidade.sensibilidade(x, y, semente=1)
    assert diferente["rho_ic95"] != um["rho_ic95"]
    assert diferente["rho"] == um["rho"]


def test_relacao_forte_nao_e_chamada_de_nula():
    x = np.arange(20, dtype=float)
    y = 2 * x + np.random.default_rng(3).normal(scale=2.0, size=20)
    r = sensibilidade.sensibilidade(x, y)
    assert r["leitura"] == "positiva"
    assert r["rho_ic95"][0] > 0


def test_ruido_puro_e_reportado_como_sem_relacao():
    gerador = np.random.default_rng(11)
    r = sensibilidade.sensibilidade(gerador.normal(size=20), gerador.normal(size=20))
    assert r["leitura"] == "sem_relacao_clara"
    assert r["rho_ic95"][0] < 0 < r["rho_ic95"][1]


def test_serie_curta_e_sem_variacao_nao_estimam():
    assert sensibilidade.sensibilidade(np.arange(5.0), np.arange(5.0))["status"] == "serie_curta"
    constante = sensibilidade.sensibilidade(np.arange(10.0), np.ones(10))
    assert constante["status"] == "sem_variacao"


def test_holm_rebaixa_sinal_que_nao_resiste_a_varios_cortes():
    leituras = [
        {"status": "ok", "p_permutacao": 0.036, "leitura": "positiva"},
        {"status": "ok", "p_permutacao": 0.2, "leitura": "sem_relacao_clara"},
        {"status": "ok", "p_permutacao": 0.7, "leitura": "sem_relacao_clara"},
        {"status": "ok", "p_permutacao": 0.9, "leitura": "sem_relacao_clara"},
    ]
    sensibilidade._ajustar_holm(leituras)
    assert leituras[0]["p_ajustado"] == pytest.approx(0.144)
    assert leituras[0]["leitura"] == "sinal_isolado"


def test_agregacao_por_safra_usa_so_meses_com_dado():
    meses = pd.period_range("2004-09", "2006-03", freq="M")
    reais = pd.Series(100.0, index=meses)
    assert sensibilidade.preco_medio_da_safra(reais, 2005, "antes") == pytest.approx(100.0)
    assert sensibilidade.preco_medio_da_safra(reais, 2005, "durante") == pytest.approx(100.0)
    assert np.isnan(sensibilidade.preco_medio_da_safra(reais.iloc[:-1], 2005, "durante"))


def test_safra_em_andamento_fica_fora(resultado):
    anos = resultado["safras"]["ano"]
    assert anos.min() == 2005
    assert anos.max() == 2025
    assert len(anos) == 21


def test_resultado_pb_e_nulo_na_leitura_principal(resultado):
    nivel = _leitura(resultado, "niveis", "antes")
    assert nivel["n"] == 21
    assert nivel["rho"] == pytest.approx(0.082, abs=0.001)
    assert nivel["rho_ic95"][0] < 0 < nivel["rho_ic95"][1]
    assert nivel["leitura"] == "sem_relacao_clara"
    variacao = _leitura(resultado, "variacoes", "antes")
    assert variacao["n"] == 20
    assert variacao["leitura"] == "sem_relacao_clara"


def test_corte_isolado_nao_vira_achado_apos_ajuste(resultado):
    durante = _leitura(resultado, "variacoes", "durante")
    assert durante["rho_ic95"][0] > 0
    assert durante["p_ajustado"] > 0.05
    assert durante["leitura"] == "sinal_isolado"
    assert {i["leitura"] for i in resultado["leituras"]} <= {"sem_relacao_clara", "sinal_isolado"}


def test_unidade_do_passo_da_inclinacao(resultado):
    assert _leitura(resultado, "niveis", "antes")["passo_do_preco"] == 1000.0
    assert _leitura(resultado, "variacoes", "antes")["passo_do_preco"] == 10.0


def test_faixa_da_reta_envolve_a_reta_central_e_e_reprodutivel(resultado, entradas):
    faixa = resultado["faixa"]
    assert len(faixa) == sensibilidade.PONTOS_DA_FAIXA
    assert all(p["inferior"] <= p["central"] <= p["superior"] for p in faixa)
    assert faixa[0]["x"] == pytest.approx(resultado["safras"]["preco"].min())
    assert faixa[-1]["x"] == pytest.approx(resultado["safras"]["preco"].max())
    outra = sensibilidade.sensibilidade_share_preco(*entradas)
    assert outra["faixa"] == faixa
