import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from canavis_api.composicao import create_app
from canavis_api.settings import Settings

RAIZ = Path(__file__).resolve().parents[3]
DADOS = RAIZ / "data" / "processed"


@pytest.fixture
def cliente():
    def _criar(geo_dir: Path = RAIZ / "data" / "geo"):
        settings = Settings(data_dir=DADOS, static_dir=DADOS / "sem-static", geo_dir=geo_dir)
        return TestClient(create_app(settings))

    return _criar


def _ids_da_malha(cliente, **params) -> set[str]:
    corpo = cliente().get("/api/v1/territorios/malha", params=params).json()
    return {area["territorio_id"] for area in corpo["areas"]}


def _ids_dos_territorios(cliente, **params) -> set[str]:
    corpo = cliente().get("/api/v1/territorios", params=params).json()
    return {t["territorio_id"] for t in corpo["territorios"]}


def test_malha_de_ufs_casa_com_os_territorios(cliente):
    assert len(_ids_da_malha(cliente, nivel="uf")) == 27
    assert _ids_da_malha(cliente, nivel="uf") == _ids_dos_territorios(cliente, nivel="uf")


def test_malha_de_microrregioes_da_pb_casa_com_os_territorios(cliente):
    malha = _ids_da_malha(cliente, nivel="microrregiao", uf="PB")
    assert len(malha) == 23
    assert malha == _ids_dos_territorios(cliente, nivel="microrregiao", uf="PB")


def test_malha_traz_atribuicao_e_geometria_poligonal(cliente):
    corpo = cliente().get("/api/v1/territorios/malha", params={"nivel": "uf"}).json()
    assert "IBGE" in corpo["atribuicao"]
    assert {a["geometria"]["type"] for a in corpo["areas"]} <= {"Polygon", "MultiPolygon"}


@pytest.mark.parametrize(
    "params",
    [
        {"nivel": "municipio"},
        {"nivel": "microrregiao"},
        {"nivel": "microrregiao", "uf": "SP"},
        {"nivel": "regiao"},
    ],
)
def test_malha_inexistente_422(cliente, params):
    r = cliente().get("/api/v1/territorios/malha", params=params)
    assert r.status_code == 422
    assert "detail" in r.json()


def test_malha_ausente_503(cliente, tmp_path):
    r = cliente(tmp_path).get("/api/v1/territorios/malha", params={"nivel": "uf"})
    assert r.status_code == 503


def test_malha_ilegivel_503(cliente, tmp_path):
    (tmp_path / "uf.geojson").write_text("{", encoding="utf-8")
    r = cliente(tmp_path).get("/api/v1/territorios/malha", params={"nivel": "uf"})
    assert r.status_code == 503


def test_arquivos_da_malha_ficam_pequenos():
    for arquivo in (RAIZ / "data" / "geo").glob("*.geojson"):
        assert arquivo.stat().st_size < 100 * 1024, arquivo.name
        assert json.loads(arquivo.read_text(encoding="utf-8"))["atribuicao"]


def _area_com_sinal(anel) -> float:
    return sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in zip(anel, anel[1:], strict=False)) / 2


def test_aneis_externos_seguem_a_orientacao_do_d3():
    for arquivo in (RAIZ / "data" / "geo").glob("*.geojson"):
        for feature in json.loads(arquivo.read_text(encoding="utf-8"))["features"]:
            for poligono in feature["geometry"]["coordinates"]:
                assert _area_com_sinal(poligono[0]) < 0, feature["properties"]
                assert all(_area_com_sinal(buraco) > 0 for buraco in poligono[1:])
