import shutil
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
        base = {"data_dir": DADOS, "static_dir": DADOS / "sem-static"}
        return TestClient(create_app(Settings(**(base | extra))))

    return _criar


def test_fontes(cliente):
    r = cliente().get("/api/v1/fontes")
    assert r.status_code == 200
    fontes = {f["fonte_id"]: f for f in r.json()["fontes"]}
    assert fontes["ibge_pam_1612"]["ultimo_ano"] == 2023
    assert fontes["anp_vendas_etanol"]["ultimo_ano"] == 2024
    assert fontes["conab_cana"]["ultimo_ano"] == 2026
    assert fontes["conab_cana"]["rotulo_ultimo"] == "estimativa"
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


def test_metodologia_traz_limitacoes_gerais_e_fontes(cliente):
    corpo = cliente().get("/api/v1/metodologia").json()
    limitacoes = {i["id"]: i for i in corpo["limitacoes"]}
    assert set(limitacoes) == {
        "zero-registrado-x-nao-divulgado",
        "produtividade-municipal-poucos-valores",
        "pam-2023",
        "conab-estimativa",
        "tendencia-depende-do-ultimo-ano",
        "quebra-nao-confirmada",
    }
    assert (
        "140 municípios com zero registrado e 1 com dado não divulgado"
        in (limitacoes["zero-registrado-x-nao-divulgado"]["texto"])
    )
    assert all(set(i) == {"id", "titulo", "texto", "nome_tecnico"} for i in corpo["limitacoes"])
    assert "divisão exploratória" in limitacoes["quebra-nao-confirmada"]["texto"]
    fontes = {f["fonte_id"]: f for f in corpo["fontes"]}
    assert fontes["cepea_esalq"]["em_uso"] is False
    assert "fins não comerciais" in fontes["cepea_esalq"]["licenca"].lower()
    assert fontes["yahoo"]["nao_oficial"] is True
    assert fontes["ibge_pam_1612"]["em_uso"] is True
    assert fontes["ibge_pam_1612"]["termos_confirmados"] is False
    assert fontes["bcb_sgs"]["termos_confirmados"] is True
    assert "ODbL" in fontes["bcb_sgs"]["licenca"]
    assert all(f["licenca"] and f["termos_url"] for f in corpo["fontes"])


def test_metodologia_ordena_e_agrupa_as_fontes_por_relevancia(cliente):
    corpo = cliente().get("/api/v1/metodologia").json()
    assert [g["titulo"] for g in corpo["grupos_de_fontes"]] == [
        "Produção e área",
        "Preços e câmbio",
        "Mercado mundial",
        "Outras",
    ]
    por_grupo = {
        g["id"]: [f["fonte_id"] for f in corpo["fontes"] if f["grupo_id"] == g["id"]]
        for g in corpo["grupos_de_fontes"]
    }
    assert por_grupo["producao-e-area"] == ["ibge_pam_1612", "conab_cana"]
    assert por_grupo["precos-e-cambio"] == ["bcb_sgs", "yahoo", "fred", "worldbank", "cepea_esalq"]
    assert por_grupo["mercado-mundial"] == ["usda_psd", "cftc"]
    assert por_grupo["outras"] == ["anp_vendas_etanol"]
    grupos_na_ordem = [f["grupo_id"] for f in corpo["fontes"]]
    assert grupos_na_ordem == sorted(
        grupos_na_ordem, key=[g["id"] for g in corpo["grupos_de_fontes"]].index
    )


def test_metodologia_traz_as_tres_datas_distintas(cliente):
    atualizacao = cliente().get("/api/v1/metodologia").json()["atualizacao"]
    assert atualizacao["periodo_de_referencia_ate"] == 2023
    assert atualizacao["ultima_coleta"].startswith("2026-")
    assert atualizacao["processado_em"].endswith("Z")


def test_metodologia_sem_construcao_nem_mercado_nao_tem_datas(cliente, tmp_path):
    destino = tmp_path / "gold"
    shutil.copytree(DADOS, destino, ignore=shutil.ignore_patterns("construcao.json"))
    corpo = cliente(data_dir=destino, external_dir=tmp_path).get("/api/v1/metodologia").json()
    assert corpo["atualizacao"] == {
        "periodo_de_referencia_ate": 2023,
        "ultima_coleta": None,
        "processado_em": None,
    }
    assert {f["fonte_id"] for f in corpo["fontes"] if f["em_uso"]} == {
        "ibge_pam_1612",
        "conab_cana",
        "anp_vendas_etanol",
    }


def test_metodologia_cobre_toda_medida_mostrada_no_mercado(cliente):
    ids = {i["id"] for i in cliente().get("/api/v1/metodologia").json()["indicadores"]}
    assert {
        "cambio_ptax",
        "preco_ice_acucar",
        "acucar_em_reais",
        "posicao_liquida_cot",
        "balanco_acucar_paises",
    } <= ids


def test_cada_indicador_tem_periodicidade_e_fonte_conhecida(cliente):
    corpo = cliente().get("/api/v1/metodologia").json()
    fontes = {f["fonte_id"] for f in corpo["fontes"]}
    for indicador in corpo["indicadores"]:
        assert indicador["periodicidade"].strip()
        assert indicador["fonte_id"] in fontes


def test_nomes_de_exibicao_das_fontes_da_gold(cliente):
    fontes = {f["fonte_id"]: f for f in cliente().get("/api/v1/fontes").json()["fontes"]}
    assert fontes["ibge_pam_1612"]["nome"] == "IBGE, Produção Agrícola Municipal (PAM)"
    assert fontes["conab_cana"]["nome"].startswith("Conab")


def test_sugestao_de_filtro_para_area_minima_sem_resultado(cliente):
    r = cliente().get(
        "/api/v1/filtros/municipios/sugestao",
        params={"uf": "PB", "ano": 2023, "area_min": 1000000},
    )
    assert r.status_code == 200
    corpo = r.json()
    assert corpo["resultados"] == 0
    assert corpo["sugestao"]["filtro"] == "area_min"
    assert corpo["sugestao"]["resultados"] > 0


def test_sugestao_vazia_quando_ha_resultado(cliente):
    r = cliente().get("/api/v1/filtros/municipios/sugestao", params={"ano": 2023})
    assert r.json()["sugestao"] is None
    assert r.json()["resultados"] > 0


def test_sugestao_com_microrregiao_desconhecida_devolve_404(cliente):
    r = cliente().get("/api/v1/filtros/municipios/sugestao", params={"micro": "99999"})
    assert r.status_code == 404
    assert "99999" in r.json()["detail"]


def test_sugestao_valida_parametros(cliente):
    r = cliente().get("/api/v1/filtros/municipios/sugestao", params={"area_min": -1})
    assert r.status_code == 422
    assert r.json()["detail"].startswith("Valor inválido para «area_min»")


def test_sugestao_do_panorama_com_pares_nao_sugere(cliente):
    corpo = cliente().get("/api/v1/filtros/panorama/sugestao", params={"ano": 2023}).json()
    assert corpo["resultados"] > 0
    assert corpo["sugestao"] is None


def test_sugestao_do_panorama_filtrado_por_porte_conta_so_o_grupo(cliente):
    corpo = (
        cliente()
        .get("/api/v1/filtros/panorama/sugestao", params={"ano": 2023, "tier": "pequena"})
        .json()
    )
    assert corpo == {"resultados": 5, "sugestao": None}


def test_sugestao_do_panorama_rejeita_grupo_desconhecido(cliente):
    r = cliente().get("/api/v1/filtros/panorama/sugestao", params={"ano": 2023, "tier": "gigante"})
    assert r.status_code == 422
    assert r.json()["detail"].startswith("Valor inválido para «tier»")


def test_sugestao_das_prioridades_com_casos_nao_sugere(cliente):
    corpo = (
        cliente()
        .get("/api/v1/filtros/prioridades/sugestao", params={"uf": "PB", "ano": 2023})
        .json()
    )
    assert corpo["resultados"] > 0
    assert corpo["sugestao"] is None


def test_sugestao_das_prioridades_valida_a_uf(cliente):
    r = cliente().get("/api/v1/filtros/prioridades/sugestao", params={"uf": "ZZ", "ano": 2023})
    assert r.status_code == 404
    assert "ZZ" in r.json()["detail"]
    r = cliente().get("/api/v1/filtros/prioridades/sugestao", params={"uf": "PB"})
    assert r.status_code == 422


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
