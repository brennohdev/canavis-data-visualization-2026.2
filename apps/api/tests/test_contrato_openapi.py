import importlib.util
import json
import re
from pathlib import Path

from fastapi.testclient import TestClient

from canavis_api.composicao import create_app
from canavis_api.settings import Settings

RAIZ = Path(__file__).resolve().parents[3]
DADOS = RAIZ / "data" / "processed"
CONGELADO = RAIZ / "apps" / "api" / "openapi.json"
BUSCA_TS = RAIZ / "apps" / "web" / "src" / "lib" / "busca.ts"


def _carregar_exportador():
    spec = importlib.util.spec_from_file_location(
        "exportar_openapi", RAIZ / "scripts" / "exportar_openapi.py"
    )
    modulo = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(modulo)
    return modulo


def test_openapi_congelado_igual_ao_gerado():
    gerado = _carregar_exportador().gerar_texto()
    assert CONGELADO.read_text(encoding="utf-8") == gerado, (
        "apps/api/openapi.json divergiu. Rode `make contrato` e commite o resultado."
    )


def test_anos_da_pam_batem_com_busca_ts():
    texto = BUSCA_TS.read_text(encoding="utf-8")
    ano_min = int(re.search(r"export const ANO_MIN = (\d+);", texto).group(1))
    ano_max = int(re.search(r"export const ANO_MAX = (\d+);", texto).group(1))
    cliente = TestClient(create_app(Settings(data_dir=DADOS, static_dir=DADOS / "sem-static")))
    fontes = {f["fonte_id"]: f for f in cliente.get("/api/v1/fontes").json()["fontes"]}
    pam = fontes["ibge_pam_1612"]
    assert (pam["primeiro_ano"], pam["ultimo_ano"]) == (ano_min, ano_max)


def test_openapi_nao_anuncia_erro_de_validacao_padrao():
    assert "HTTPValidationError" not in CONGELADO.read_text(encoding="utf-8")


def test_openapi_descreve_todas_as_rotas_novas():
    rotas = json.loads(CONGELADO.read_text(encoding="utf-8"))["paths"]
    esperadas = {
        "/api/v1/saude",
        "/api/v1/fontes",
        "/api/v1/territorios",
        "/api/v1/indicadores/panorama",
        "/api/v1/indicadores/serie",
        "/api/v1/indicadores/ranking",
        "/api/v1/indicadores/mix",
        "/api/v1/municipios",
        "/api/v1/metodologia",
    }
    assert esperadas <= set(rotas)


def test_tiers_do_busca_ts_batem_com_a_dimensao_territorio():
    import duckdb

    texto = BUSCA_TS.read_text(encoding="utf-8")
    bloco = re.search(r"export const TIERS = \{(.*?)\} as const;", texto, re.DOTALL).group(1)
    do_front = set(re.findall(r':\s*"([^"]+)"', bloco))
    parquet = DADOS / "dim_territorio.parquet"
    linhas = duckdb.connect().execute(
        "SELECT DISTINCT tier FROM read_parquet(?) WHERE nivel_territorial = 'uf' AND tier IS NOT NULL",
        [str(parquet)],
    )
    assert do_front == {linha[0] for linha in linhas.fetchall()}


def test_ano_padrao_do_busca_ts_e_o_ultimo_ano():
    texto = BUSCA_TS.read_text(encoding="utf-8")
    assert re.search(r"export const ANO_PADRAO = ANO_MAX;", texto)
