import shutil
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from canavis_api.composicao import create_app
from canavis_api.settings import Settings

RAIZ = Path(__file__).resolve().parents[3]
EXTERNO = RAIZ / "data" / "external"
URL = "/api/v1/indicadores/sensibilidade-mix"


def _cliente(externo: Path = EXTERNO):
    settings = Settings(
        data_dir=RAIZ / "data" / "processed",
        static_dir=externo / "sem-static",
        external_dir=externo,
    )
    return TestClient(create_app(settings))


def _leitura(corpo, base, janela="antes"):
    return next(
        item
        for item in corpo["leituras"]
        if item["base"] == base and item["janela_preco"] == janela
    )


def test_pb_nao_mostra_relacao_clara_entre_preco_e_fatia_de_acucar():
    r = _cliente().get(URL, params={"uf": "PB"})
    assert r.status_code == 200
    corpo = r.json()
    assert corpo["status"] == "ok"
    assert corpo["fonte_preco"] == "worldbank"
    assert corpo["fonte_cambio"] == "bcb_sgs"
    assert len(corpo["safras"]) == 21
    assert corpo["safras"][0]["safra"] == "2005/06"
    assert corpo["safras"][-1]["safra"] == "2025/26"
    niveis = _leitura(corpo, "niveis")
    assert niveis["leitura"] == "sem_relacao_clara"
    assert niveis["rho"] == pytest.approx(0.082, abs=0.001)
    assert niveis["rho_ic95_inferior"] < 0 < niveis["rho_ic95_superior"]
    assert len(corpo["leituras"]) == 4
    faixa = corpo["faixa"]
    assert len(faixa) == 6
    assert faixa[0]["preco_reais_t"] == min(s["preco_reais_t"] for s in corpo["safras"])
    assert all(p["inferior"] <= p["central"] <= p["superior"] for p in faixa)


def test_resposta_e_reprodutivel_entre_chamadas():
    cliente = _cliente()
    primeira = cliente.get(URL, params={"uf": "PB"}).json()
    assert cliente.get(URL, params={"uf": "PB"}).json() == primeira


def test_uf_sem_industria_devolve_dados_insuficientes():
    corpo = _cliente().get(URL, params={"uf": "AC"}).json()
    assert corpo["status"] == "dados_insuficientes"
    assert all(item["status"] != "ok" for item in corpo["leituras"])


def test_sem_mercado_devolve_indisponivel(tmp_path):
    vazio = tmp_path / "external"
    vazio.mkdir()
    corpo = _cliente(vazio).get(URL, params={"uf": "PB"}).json()
    assert corpo["status"] == "mercado_indisponivel"
    assert corpo["leituras"] == []


def test_sem_preco_do_banco_mundial_devolve_indisponivel(tmp_path):
    copia = tmp_path / "external"
    shutil.copytree(EXTERNO, copia)
    (copia / "worldbank.parquet").unlink()
    corpo = _cliente(copia).get(URL, params={"uf": "PB"}).json()
    assert corpo["status"] == "mercado_indisponivel"


@pytest.mark.parametrize("uf", ["P", "ZZZ", "12"])
def test_uf_invalida(uf):
    assert _cliente().get(URL, params={"uf": uf}).status_code == 422


def test_uf_desconhecida_devolve_404():
    assert _cliente().get(URL, params={"uf": "ZZ"}).status_code == 404
