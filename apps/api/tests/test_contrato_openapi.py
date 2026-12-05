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
        "/api/v1/filtros/municipios/sugestao",
    }
    assert esperadas <= set(rotas)


def _bloco_ts(nome):
    texto = BUSCA_TS.read_text(encoding="utf-8")
    bloco = re.search(rf"export const {nome} = \{{(.*?)\}} as const;", texto, re.DOTALL).group(1)
    return dict(re.findall(r"(\w+):\s*\"([^\"]+)\"", bloco))


def test_tiers_do_busca_ts_batem_com_a_dimensao_territorio():
    import duckdb

    do_front = set(_bloco_ts("TIERS").values())
    parquet = DADOS / "dim_territorio.parquet"
    linhas = duckdb.connect().execute(
        "SELECT DISTINCT tier FROM read_parquet(?) WHERE nivel_territorial = 'uf' AND tier IS NOT NULL",
        [str(parquet)],
    )
    assert do_front == {linha[0] for linha in linhas.fetchall()}


def test_rotulos_de_porte_do_front_coincidem_com_os_da_api():
    from canavis_api.dominio.territorio import GRUPOS_DE_PORTE

    valores = _bloco_ts("TIERS")
    rotulos = _bloco_ts("ROTULO_DO_TIER")
    assert set(valores) == set(rotulos) == set(GRUPOS_DE_PORTE)
    for slug, (tier, rotulo) in GRUPOS_DE_PORTE.items():
        assert valores[slug] == tier
        assert rotulos[slug] == rotulo


def test_ano_padrao_do_busca_ts_e_o_ultimo_ano():
    texto = BUSCA_TS.read_text(encoding="utf-8")
    assert re.search(r"export const ANO_PADRAO = ANO_MAX;", texto)


def test_definicoes_do_front_coincidem_com_o_catalogo():
    import yaml

    texto = (RAIZ / "apps" / "web" / "src" / "lib" / "definicoes.ts").read_text(encoding="utf-8")
    bloco = re.search(r"NOME_DO_INDICADOR = \{(.*?)\} as const;", texto, re.DOTALL).group(1)
    do_front = dict(re.findall(r'^\s+(\w+): "([^"]+)",$', bloco, re.MULTILINE))
    catalogo = yaml.safe_load((RAIZ / "config" / "indicadores.yaml").read_text(encoding="utf-8"))
    do_catalogo = {i["id"]: i["nome"] for i in catalogo["indicadores"]}
    assert do_front == do_catalogo
