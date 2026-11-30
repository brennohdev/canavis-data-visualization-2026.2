from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from canavis_api.composicao import create_app
from canavis_api.settings import Settings

RAIZ = Path(__file__).resolve().parents[3]


@pytest.fixture
def cliente():
    def _criar(data_dir: Path = RAIZ / "data" / "processed", static_dir: Path | None = None):
        settings = Settings(data_dir=data_dir, static_dir=static_dir or data_dir / "sem-static")
        return TestClient(create_app(settings))

    return _criar


def test_saude_ok(cliente):
    r = cliente().get("/api/v1/saude")
    assert r.status_code == 200
    corpo = r.json()
    assert corpo["status"] == "ok" and corpo["dados"] is True
    fontes = {f["fonte_id"]: f for f in corpo["fontes"]}
    assert {i: f["ultimo_ano"] for i, f in fontes.items()} == {
        "ibge_pam_1612": 2023,
        "anp_vendas_etanol": 2024,
        "conab_cana": 2026,
    }
    assert all(set(f) == {"fonte_id", "ultimo_ano", "defasagem_anos"} for f in fontes.values())


def test_producao_pb_2021(cliente):
    r = cliente().get("/api/v1/uf/PB/producao", params={"ano": 2021})
    assert r.status_code == 200
    corpo = r.json()
    assert corpo["territorio_id"] == "uf:25"
    assert corpo["nome"] == "Paraíba"
    assert corpo["produtividade_t_ha"] == pytest.approx(55.653875)
    assert corpo["quantidade_produzida_t"] == 5630113.0


def test_sigla_desconhecida_404(cliente):
    assert cliente().get("/api/v1/uf/XX/producao?ano=2021").status_code == 404


def test_ano_fora_do_intervalo_404(cliente):
    assert cliente().get("/api/v1/uf/PB/producao?ano=1999").status_code == 404


def test_ano_invalido_422(cliente):
    r = cliente().get("/api/v1/uf/PB/producao?ano=abc")
    assert r.status_code == 422
    assert isinstance(r.json()["detail"], str)
    assert r.json()["detail"].startswith("Valor inválido para «ano»: ")
    assert "abc" not in r.json()["detail"]


def test_injecao_de_sql_na_sigla_404(cliente):
    r = cliente().get("/api/v1/uf/PB' OR '1'='1/producao?ano=2021")
    assert r.status_code == 404
    r = cliente().get("/api/v1/uf/{s}/producao".format(s="PB%27%20OR%20%271%27=%271"))
    assert r.status_code == 404


def test_dados_ausentes_503(cliente, tmp_path):
    c = cliente(data_dir=tmp_path)
    r = c.get("/api/v1/saude")
    assert r.status_code == 503
    assert r.json() == {"status": "degradado", "dados": False, "fontes": []}
    r = c.get("/api/v1/uf/PB/producao?ano=2021")
    assert r.status_code == 503
    assert "indisponíveis" in r.json()["detail"]


def test_fallback_spa(cliente, tmp_path):
    (tmp_path / "index.html").write_text("<html>spa</html>")
    c = cliente(static_dir=tmp_path)
    r = c.get("/uf/PB?ano=2021")
    assert r.status_code == 200 and "spa" in r.text
    r = c.get("/api/v1/inexistente")
    assert r.status_code == 404
    assert r.headers["content-type"].startswith("application/json")


def test_parquet_corrompido_503(cliente, tmp_path):
    (tmp_path / "fato_producao_uf.parquet").write_text("lixo")
    (tmp_path / "dim_territorio.parquet").write_text("lixo")
    r = cliente(data_dir=tmp_path).get("/api/v1/uf/PB/producao?ano=2021")
    assert r.status_code == 503
    assert str(tmp_path) not in r.text


def test_openapi_descreve_producao_uf(cliente):
    esquema = cliente().get("/openapi.json").json()["components"]["schemas"]["ProducaoUFResposta"]
    assert set(esquema["properties"]) == {
        "sigla",
        "territorio_id",
        "nome",
        "ano",
        "produtividade_t_ha",
        "quantidade_produzida_t",
        "area_colhida_ha",
    }


def test_docs_200(cliente):
    assert cliente().get("/docs").status_code == 200
