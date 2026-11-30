from datetime import date
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from canavis_api.composicao import create_app
from canavis_api.dominio.erros import MercadoIndisponivel
from canavis_api.dominio.mercado import PontoSerie
from canavis_api.settings import Settings

RAIZ = Path(__file__).resolve().parents[3]


@pytest.fixture
def cliente():
    return _cliente()


def _cliente(regras_file=RAIZ / "config" / "regras.yaml"):
    return TestClient(
        create_app(
            Settings(
                data_dir=RAIZ / "data" / "processed",
                static_dir=RAIZ / "sem-static",
                external_dir=RAIZ / "data" / "external",
                catalog_file=RAIZ / "config" / "indicadores.yaml",
                regras_file=regras_file,
            )
        )
    )


def test_pb_2023_cobertura_atr_e_tendencia(cliente):
    resposta = cliente.get("/api/v1/insights", params={"ano": 2023, "ref": "grupo"})
    assert resposta.status_code == 200, resposta.text
    regras = {i["regra_id"]: i for i in resposta.json()["itens"]}
    assert "64,69 t/ha" in regras["R01"]["texto"]
    assert "R07" not in regras
    assert regras["R04"]["evidencias"] == {
        "ano": 2023,
        "presente": 82,
        "sem_producao": 140,
        "suprimido": 1,
        "sem_registro": 0,
    }
    assert regras["R10"]["evidencias"]["share_atr_pct"] == pytest.approx(27.54, abs=0.01)
    assert "R16" in regras


def test_prioridades_linkaveis_limitadas_e_recusa(cliente):
    r = cliente.get("/api/v1/prioridades?uf=PB&ano=2023&n=2")
    assert r.status_code == 200
    assert len(r.json()["itens"]) == 2
    assert all(i["funcao"] in {"sugerir", "destacar"} for i in r.json()["itens"])
    r = cliente.get("/api/v1/prioridades?uf=PB&ano=1900")
    assert r.status_code == 200
    assert [i["regra_id"] for i in r.json()["itens"]] == ["R12"]


@pytest.mark.parametrize(
    ("url", "status"),
    [
        ("/api/v1/insights?territorio=uf:99", 404),
        ("/api/v1/insights?ref=invalida", 422),
        ("/api/v1/insights?meta=0", 422),
        ("/api/v1/prioridades?n=4", 422),
    ],
)
def test_insights_preserva_contrato_de_erro(cliente, url, status):
    resposta = cliente.get(url)
    assert resposta.status_code == status
    assert isinstance(resposta.json()["detail"], str)


def test_falha_de_preco_nao_bloqueia_psd(monkeypatch):
    class Mercado:
        def __init__(self, diretorio):
            pass

        def disponivel(self):
            return True

        def pontos(self, series, desde, ate):
            if "psd_in_exportacoes" in series:
                return [
                    PontoSerie("psd_in_exportacoes", "usda_psd", "mil t", date(2022, 1, 1), 100),
                    PontoSerie("psd_in_exportacoes", "usda_psd", "mil t", date(2023, 1, 1), 120),
                ]
            raise MercadoIndisponivel()

    monkeypatch.setattr("canavis_api.composicao.MercadoDuckDB", Mercado)
    resposta = _cliente().get("/api/v1/insights?ano=2023&mercado=true")
    assert resposta.status_code == 200, resposta.text
    itens = resposta.json()["itens"]
    regras = {i["regra_id"] for i in itens}
    assert "R11" not in regras
    assert "R14" not in regras
    avisos = [i for i in itens if i["regra_id"] == "R03"]
    assert len(avisos) == 1
    assert "ICE/PTAX" in avisos[0]["texto"]
    psd = next(i for i in itens if i["regra_id"] == "R15")
    assert "2023/24" in psd["texto"]
    assert psd["evidencias"]["variacao_pct"] == 20


@pytest.mark.parametrize(("ano", "status"), [(2023, "ok"), (1900, "base_insuficiente")])
def test_ranking_municipal_recusa_base_sem_produtores(cliente, ano, status):
    resposta = cliente.get(
        "/api/v1/indicadores/ranking",
        params={
            "nivel": "municipio",
            "indicador": "quantidade_produzida_t",
            "uf": "PB",
            "ano": ano,
            "limite": 2,
        },
    )
    assert resposta.status_code == 200, resposta.text
    corpo = resposta.json()
    assert corpo["status"] == status
    assert len(corpo["itens"]) == (2 if status == "ok" else 0)


def test_ranking_e_insights_usam_o_mesmo_limiar(tmp_path):
    original = (RAIZ / "config" / "regras.yaml").read_text(encoding="utf-8")
    regras = tmp_path / "regras.yaml"
    regras.write_text(original.replace("produtores_min: 5", "produtores_min: 83"), encoding="utf-8")
    cliente = _cliente(regras)
    r = cliente.get("/api/v1/insights?ano=2023")
    assert r.status_code == 200, r.text
    recusa = next(i for i in r.json()["itens"] if i["regra_id"] == "R12")
    assert "poucos municípios produtores" in recusa["texto"]
    r = cliente.get(
        "/api/v1/indicadores/ranking?nivel=municipio&indicador=area_colhida_ha&uf=PB&ano=2023"
    )
    assert r.status_code == 200, r.text
    assert r.json()["status"] == "base_insuficiente"
    assert r.json()["itens"] == []


@pytest.mark.parametrize("valor", ["muitos", "true", ".nan", "0"])
def test_catalogo_com_limiar_invalido_retorna_503(tmp_path, valor):
    original = (RAIZ / "config" / "regras.yaml").read_text(encoding="utf-8")
    regras = tmp_path / "regras.yaml"
    regras.write_text(
        original.replace("produtores_min: 5", f"produtores_min: {valor}"), encoding="utf-8"
    )
    resposta = _cliente(regras).get("/api/v1/insights")
    assert resposta.status_code == 503
    assert isinstance(resposta.json()["detail"], str)
