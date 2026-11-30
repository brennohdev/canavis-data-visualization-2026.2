from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from canavis_api.composicao import create_app
from canavis_api.settings import Settings

RAIZ = Path(__file__).resolve().parents[3]
DADOS = RAIZ / "data" / "processed"


@pytest.fixture
def cliente():
    def _criar(**extra):
        settings = Settings(data_dir=DADOS, static_dir=DADOS / "sem-static", **extra)
        return TestClient(create_app(settings))

    return _criar


def test_fontes(cliente):
    r = cliente().get("/api/v1/fontes")
    assert r.status_code == 200
    fontes = {f["fonte_id"]: f for f in r.json()["fontes"]}
    assert fontes["ibge_pam_1612"]["ultimo_ano"] == 2023
    assert fontes["anp_vendas_etanol"]["ultimo_ano"] == 2024
    assert fontes["conab_cana"]["ultimo_ano"] == 2026
    assert fontes["conab_cana"]["rotulo_ultimo"] == "previsão"
    assert fontes["ibge_pam_1612"]["rotulo_ultimo"] is None
    assert isinstance(fontes["ibge_pam_1612"]["defasagem_anos"], int)
    assert fontes["ibge_pam_1612"]["tipo"] == "gold"


def test_fontes_externas_sem_diretorio(cliente, tmp_path):
    r = cliente(external_dir=tmp_path).get("/api/v1/fontes")
    assert r.status_code == 200
    assert {f["tipo"] for f in r.json()["fontes"]} == {"gold"}


def test_territorios_por_nivel_e_uf(cliente):
    r = cliente().get("/api/v1/territorios", params={"nivel": "uf"})
    assert r.status_code == 200
    assert len(r.json()["territorios"]) == 27
    r = cliente().get("/api/v1/territorios", params={"nivel": "municipio", "uf": "pb"})
    itens = r.json()["territorios"]
    assert itens and all(i["uf"] == "PB" for i in itens)
    assert set(itens[0]) == {"territorio_id", "nome", "nivel", "uf", "tier"}


def test_territorios_uf_sem_registro_devolve_lista_vazia(cliente):
    r = cliente().get("/api/v1/territorios", params={"uf": "XX"})
    assert r.status_code == 200 and r.json() == {"territorios": []}


@pytest.mark.parametrize(
    ("caminho", "parametro"),
    [
        ("/api/v1/territorios?nivel=pais", "nivel"),
        ("/api/v1/territorios?uf=PBB", "uf"),
        ("/api/v1/territorios?uf=P1", "uf"),
        ("/api/v1/territorios?uf=PB'%20OR%20'1'='1", "uf"),
        ("/api/v1/territorios?nivel=uf;DROP%20TABLE%20x", "nivel"),
    ],
)
def test_parametros_invalidos_422(cliente, caminho, parametro):
    r = cliente().get(caminho)
    assert r.status_code == 422
    detalhe = r.json()["detail"]
    assert isinstance(detalhe, str)
    assert detalhe.startswith(f"Valor inválido para «{parametro}»: ")
    assert "DROP" not in detalhe and "'1'" not in detalhe
    assert "loc" not in detalhe and "type" not in detalhe


def test_metodologia(cliente):
    r = cliente().get("/api/v1/metodologia")
    assert r.status_code == 200
    corpo = r.json()
    assert corpo["versao"] == 1
    assert {p["id"] for p in corpo["parametros"]} >= {"fator_atr_acucar"}
    ids = {i["id"] for i in corpo["indicadores"]}
    assert {"produtividade_ponderada", "situacao_cobertura"} <= ids
    assert all("paridade" not in i for i in corpo["indicadores"])
    assert all(i["limitacoes"] for i in corpo["indicadores"])


def test_metodologia_sem_catalogo_503(cliente, tmp_path):
    r = cliente(catalog_file=tmp_path / "nada.yaml").get("/api/v1/metodologia")
    assert r.status_code == 503
    assert str(tmp_path) not in r.text


def test_timeout_vira_503_com_texto_fixo(monkeypatch):
    monkeypatch.setattr(
        "canavis_api.repositorios.indicadores_duckdb._SQL_FONTES",
        "SELECT CAST(count(*) AS VARCHAR), '', '', '' FROM range(100000000000) a, range(1000000) b",
    )
    app = create_app(Settings(data_dir=DADOS, static_dir=DADOS / "sem-static", query_timeout_s=0.3))
    r = TestClient(app).get("/api/v1/fontes")
    assert r.status_code == 503
    assert r.json() == {"detail": "A consulta demorou mais que o permitido. Tente novamente."}


def test_openapi_declara_erros_com_detail(cliente):
    esquema = cliente().get("/openapi.json").json()
    resposta_422 = esquema["paths"]["/api/v1/territorios"]["get"]["responses"]["422"]
    assert resposta_422["content"]["application/json"]["schema"]["$ref"].endswith("ErroResposta")
    assert "HTTPValidationError" not in esquema["components"]["schemas"]
