from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from canavis_api.composicao import create_app
from canavis_api.settings import Settings

RAIZ = Path(__file__).resolve().parents[3]
DADOS = RAIZ / "data" / "processed"
BASE = "/api/v1/indicadores"


@pytest.fixture(scope="module")
def cliente():
    return TestClient(create_app(Settings(data_dir=DADOS, static_dir=DADOS / "sem-static")))


def _itens(cliente, **params):
    r = cliente.get(f"{BASE}/tendencias", params={"nivel": "microrregiao", "uf": "PB", **params})
    assert r.status_code == 200
    return r.json()


def test_tendencias_das_microrregioes_da_pb(cliente):
    corpo = _itens(cliente, janela=10)
    assert corpo["nivel"] == "microrregiao"
    assert corpo["janela"] == 10
    assert len(corpo["itens"]) == 23
    classes = {item["classe"] for item in corpo["itens"]}
    assert classes <= {"sobe", "estavel", "cai", "indisponivel"}
    assert {"sobe", "estavel", "indisponivel"} <= classes
    sem_estimativa = [i for i in corpo["itens"] if i["status"] != "ok"]
    assert sem_estimativa
    assert all(i["inclinacao_t_ha_ano"] is None for i in sem_estimativa)


def test_tendencia_da_microrregiao_bate_com_a_serie(cliente):
    item = next(i for i in _itens(cliente)["itens"] if i["territorio_id"] == "microrregiao:25015")
    serie = cliente.get(
        f"{BASE}/serie",
        params={"territorio": "microrregiao:25015", "indicador": "produtividade_t_ha"},
    ).json()
    da_serie = next(t for t in serie["tendencias"] if t["janela"] == 10 and not t["sem_ultimo_ano"])
    assert item["classe"] == da_serie["classe"] == "sobe"
    assert item["inclinacao_t_ha_ano"] == pytest.approx(da_serie["inclinacao_t_ha_ano"])
    assert item["ic95_inferior"] == pytest.approx(da_serie["ic95_inferior"])
    assert item["ic95_inferior"] > 0
    assert item["robusta_concorda"] is True
    assert item["inclinacao_robusta_t_ha_ano"] == pytest.approx(
        da_serie["inclinacao_robusta_t_ha_ano"]
    )


def test_estavel_quando_o_intervalo_inclui_zero(cliente):
    estaveis = [i for i in _itens(cliente)["itens"] if i["classe"] == "estavel"]
    assert estaveis
    for item in estaveis:
        assert item["ic95_inferior"] <= 0 <= item["ic95_superior"]
        assert item["robusta_concorda"] is None


def test_janela_de_21_anos_e_nivel_uf(cliente):
    r = cliente.get(f"{BASE}/tendencias", params={"nivel": "uf", "janela": 21})
    assert r.status_code == 200
    pb = next(i for i in r.json()["itens"] if i["territorio_id"] == "uf:25")
    assert pb["classe"] == "sobe"
    assert pb["n"] == 21


@pytest.mark.parametrize(
    "params",
    [
        {"nivel": "municipio"},
        {"nivel": "microrregiao", "janela": 7},
        {"nivel": "microrregiao", "uf": "ZZ"},
    ],
)
def test_parametros_invalidos_voltam_com_erro_legivel(cliente, params):
    r = cliente.get(f"{BASE}/tendencias", params=params)
    assert r.status_code in {404, 422}
    assert "detail" in r.json()
