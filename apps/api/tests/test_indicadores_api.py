from pathlib import Path
import pytest
from fastapi.testclient import TestClient
from canavis_api.composicao import create_app
from canavis_api.dominio.indicadores import IndicadorRanking, IndicadorSerie
from canavis_api.settings import Settings
from canavis.config import carregar_indicadores_de

RAIZ = Path(__file__).resolve().parents[3]
DADOS = RAIZ / "data" / "processed"
BASE = "/api/v1"
PB = "uf:25"


@pytest.fixture(scope="module")
def cliente():
    return TestClient(create_app(Settings(data_dir=DADOS, static_dir=DADOS / "sem-static")))


def _indicadores(corpo):
    return {item["id"]: item["valor"] for item in corpo["indicadores"]}


def test_panorama_pb_2023_bate_com_valores_auditados(cliente):
    r = cliente.get(f"{BASE}/indicadores/panorama", params={"territorio": PB, "ano": 2023})
    assert r.status_code == 200
    corpo = r.json()
    valores = _indicadores(corpo)
    assert valores["produtividade_ponderada"] == pytest.approx(64.69, abs=0.01)
    assert valores["desvio_vs_selecao"] == pytest.approx(-16.96, abs=0.01)
    assert valores["desvio_vs_grupo"] == pytest.approx(3.41, abs=0.01)
    assert valores["participacao_regional"] == pytest.approx(0.90, abs=0.01)
    assert valores["share_atr_acucar"] == pytest.approx(27.54, abs=0.01)
    assert corpo["industria"]["safra"] == "2023/24"
    assert corpo["situacao"] == "presente"
    assert "participacao_municipio_area_pb" not in valores


def test_panorama_usa_ultimo_ano_da_pam_por_padrao(cliente):
    corpo = cliente.get(f"{BASE}/indicadores/panorama", params={"territorio": PB}).json()
    assert corpo["ano"] == 2023


def test_panorama_municipio_traz_participacao_na_area_da_pb(cliente):
    r = cliente.get(
        f"{BASE}/indicadores/panorama",
        params={"territorio": "municipio:2511202", "ano": 2023},
    )
    assert r.status_code == 200
    corpo = r.json()
    valores = _indicadores(corpo)
    assert valores["participacao_municipio_area_pb"] == pytest.approx(16.48, abs=0.01)
    assert "desvio_vs_grupo" not in valores
    assert corpo["industria"] is None


def test_panorama_sem_registro_devolve_200_com_nulos(cliente):
    r = cliente.get(
        f"{BASE}/indicadores/panorama",
        params={"territorio": "municipio:2511202", "ano": 1990},
    )
    assert r.status_code == 200
    corpo = r.json()
    assert corpo["situacao"] == "sem_registro"
    assert corpo["quantidade_produzida_t"] is None
    assert all(valor is None for valor in _indicadores(corpo).values())


def test_territorio_inexistente_devolve_404(cliente):
    r = cliente.get(f"{BASE}/indicadores/panorama", params={"territorio": "uf:99"})
    assert r.status_code == 404
    assert isinstance(r.json()["detail"], str)


def test_serie_tendencia_10_anos_da_pb(cliente):
    r = cliente.get(f"{BASE}/indicadores/serie", params={"territorio": PB})
    assert r.status_code == 200
    corpo = r.json()
    assert corpo["indicador"] == "produtividade_t_ha"
    assert corpo["unidade"] == "t/ha"
    assert len(corpo["pontos"]) == 21
    assert {"ano", "valor", "situacao"} == set(corpo["pontos"][0])
    dez = next(t for t in corpo["tendencias"] if t["janela"] == 10 and not t["sem_ultimo_ano"])
    assert dez["inclinacao_t_ha_ano"] == pytest.approx(0.490, abs=0.001)
    assert dez["ic95_inferior"] == pytest.approx(-0.24, abs=0.01)
    assert dez["ic95_superior"] == pytest.approx(1.22, abs=0.01)
    assert len(corpo["tendencias"]) == 6


def test_serie_recorte_mantem_tendencia_sobre_serie_inteira(cliente):
    corpo = cliente.get(
        f"{BASE}/indicadores/serie",
        params={"territorio": PB, "ano_inicial": 2022, "ano_final": 2023},
    ).json()
    assert [p["ano"] for p in corpo["pontos"]] == [2022, 2023]
    dez = next(t for t in corpo["tendencias"] if t["janela"] == 10 and not t["sem_ultimo_ano"])
    assert dez["inclinacao_t_ha_ano"] == pytest.approx(0.490, abs=0.001)


def test_serie_municipio_nao_tem_tendencia(cliente):
    corpo = cliente.get(
        f"{BASE}/indicadores/serie", params={"territorio": "municipio:2511202"}
    ).json()
    assert corpo["tendencias"] == []
    assert corpo["pontos"]


def test_serie_nivel_suavizado_em_municipio_devolve_422(cliente):
    r = cliente.get(
        f"{BASE}/indicadores/serie",
        params={"territorio": "municipio:2511202", "indicador": "nivel_suavizado_t_ha"},
    )
    assert r.status_code == 422
    assert "indicador" in r.json()["detail"]


def test_serie_intervalo_invertido_devolve_422(cliente):
    r = cliente.get(
        f"{BASE}/indicadores/serie",
        params={"territorio": PB, "ano_inicial": 2020, "ano_final": 2010},
    )
    assert r.status_code == 422


def test_ranking_de_ufs_por_produtividade(cliente):
    r = cliente.get(
        f"{BASE}/indicadores/ranking",
        params={"nivel": "uf", "indicador": "produtividade_ponderada", "limite": 5},
    )
    assert r.status_code == 200
    corpo = r.json()
    assert corpo["ano"] == 2023
    assert [i["posicao"] for i in corpo["itens"]] == [1, 2, 3, 4, 5]
    valores = [i["valor"] for i in corpo["itens"]]
    assert valores == sorted(valores, reverse=True)


def test_ranking_produtividade_expoe_referencia_e_contas_de_df_go_sp_pb(cliente):
    resposta = cliente.get(
        f"{BASE}/indicadores/ranking",
        params={
            "nivel": "uf",
            "indicador": "produtividade_ponderada",
            "ano": 2023,
            "limite": 100,
        },
    )
    assert resposta.status_code == 200
    corpo = resposta.json()
    referencia = corpo["referencia_produtividade_t_ha"]
    assert referencia == pytest.approx(77.9009038820)
    por_id = {item["territorio_id"]: item["valor"] for item in corpo["itens"]}
    esperados = {
        "uf:53": (85.0, 7.0990961180),
        "uf:52": (83.4071033364, 5.5061994544),
        "uf:35": (80.0661395516, 2.1652356696),
        "uf:25": (64.6923844485, -13.2085194335),
    }
    for territorio_id, (produtividade, diferenca) in esperados.items():
        assert por_id[territorio_id] == pytest.approx(produtividade)
        assert por_id[territorio_id] - referencia == pytest.approx(diferenca)


def test_formula_anterior_usa_uma_referencia_por_grupo_para_df_sp_pb(cliente):
    produtividade = cliente.get(
        f"{BASE}/indicadores/ranking",
        params={
            "nivel": "uf",
            "indicador": "produtividade_ponderada",
            "ano": 2023,
            "limite": 100,
        },
    ).json()
    desvios = cliente.get(
        f"{BASE}/indicadores/ranking",
        params={
            "nivel": "uf",
            "indicador": "desvio_vs_grupo",
            "ano": 2023,
            "limite": 100,
        },
    ).json()
    produtividades = {item["territorio_id"]: item["valor"] for item in produtividade["itens"]}
    percentuais = {item["territorio_id"]: item["valor"] for item in desvios["itens"]}
    esperados = {
        "uf:53": (85.0, 35.0359928014, 142.6076534543),
        "uf:35": (80.0661395516, 78.7933619957, 1.6153360178),
        "uf:25": (64.6923844485, 62.5608197218, 3.4071879750),
    }
    for territorio_id, (valor, referencia, percentual) in esperados.items():
        assert produtividades[territorio_id] == pytest.approx(valor)
        assert percentuais[territorio_id] == pytest.approx(percentual)
        referencia_reconstituida = valor / (1 + percentual / 100)
        assert referencia_reconstituida == pytest.approx(referencia)

    ordem = [item["territorio_id"] for item in desvios["itens"]]
    assert ordem.index("uf:25") < ordem.index("uf:35")


def test_referencia_de_produtividade_nao_acompanha_outros_rankings(cliente):
    corpo = cliente.get(
        f"{BASE}/indicadores/ranking",
        params={"nivel": "uf", "indicador": "participacao_regional", "ano": 2023},
    ).json()
    assert corpo["referencia_produtividade_t_ha"] is None


def test_ranking_asc_e_filtro_por_uf(cliente):
    r = cliente.get(
        f"{BASE}/indicadores/ranking",
        params={
            "nivel": "municipio",
            "indicador": "quantidade_produzida_t",
            "uf": "pb",
            "ordem": "asc",
            "limite": 100,
        },
    )
    assert r.status_code == 200
    itens = r.json()["itens"]
    assert len(itens) == 100
    com_valor = [i["valor"] for i in itens if i["valor"] is not None]
    assert com_valor == sorted(com_valor)
    nulos = [i for i in itens if i["valor"] is None]
    assert all(i["posicao"] is None for i in nulos)
    indices_nulos = [n for n, i in enumerate(itens) if i["valor"] is None]
    assert indices_nulos == list(range(len(itens) - len(indices_nulos), len(itens)))


def test_ranking_participacao_e_desvio(cliente):
    for indicador in ("participacao_regional", "desvio_vs_selecao"):
        r = cliente.get(
            f"{BASE}/indicadores/ranking",
            params={"nivel": "uf", "indicador": indicador, "limite": 100},
        )
        assert r.status_code == 200
        itens = {i["territorio_id"]: i["valor"] for i in r.json()["itens"]}
        assert len(itens) == 27
    assert itens[PB] == pytest.approx(-16.96, abs=0.01)


def test_ranking_uf_com_nivel_uf_devolve_422(cliente):
    r = cliente.get(
        f"{BASE}/indicadores/ranking",
        params={"nivel": "uf", "indicador": "area_colhida_ha", "uf": "PB"},
    )
    assert r.status_code == 422


def test_ranking_uf_desconhecida_devolve_404(cliente):
    r = cliente.get(
        f"{BASE}/indicadores/ranking",
        params={"nivel": "municipio", "indicador": "area_colhida_ha", "uf": "XX"},
    )
    assert r.status_code == 404
    assert r.json() == {"detail": "Território «XX» não encontrado."}


def test_mix_da_pb(cliente):
    r = cliente.get(f"{BASE}/indicadores/mix", params={"uf": "PB"})
    assert r.status_code == 200
    corpo = r.json()
    assert corpo["uf"] == "PB"
    ponto = next(p for p in corpo["pontos"] if p["ano"] == 2023)
    assert ponto["safra"] == "2023/24"
    assert ponto["share_atr_acucar"] == pytest.approx(27.54, abs=0.01)
    assert ponto["share_atr_etanol"] == pytest.approx(72.46, abs=0.01)
    assert ponto["atr_acucar_kg"] > 0


def test_mix_recorte_e_uf_desconhecida(cliente):
    corpo = cliente.get(
        f"{BASE}/indicadores/mix", params={"uf": "PB", "ano_inicial": 2022, "ano_final": 2023}
    ).json()
    assert [p["ano"] for p in corpo["pontos"]] == [2022, 2023]
    assert cliente.get(f"{BASE}/indicadores/mix", params={"uf": "XX"}).status_code == 404


def test_municipios_padrao_pb(cliente):
    r = cliente.get(f"{BASE}/municipios")
    assert r.status_code == 200
    corpo = r.json()
    assert corpo["ano"] == 2023
    assert corpo["cobertura"] == {
        "presente": 82,
        "sem_producao": 140,
        "suprimido": 1,
        "sem_registro": 0,
    }
    assert len(corpo["itens"]) == 223
    nomes = [i["nome"] for i in corpo["itens"]]
    assert nomes[:2] == ["Água Branca - PB", "Aguiar - PB"]
    participacoes = [
        i["participacao_area_pb"] for i in corpo["itens"] if i["situacao"] == "presente"
    ]
    assert sum(participacoes) == pytest.approx(100.0, abs=1e-6)


def test_municipios_ordenados_por_area(cliente):
    corpo = cliente.get(
        f"{BASE}/municipios", params={"ordenar": "area_colhida_ha", "ordem": "desc"}
    ).json()
    assert corpo["itens"][0]["nome"].startswith("Pedras de Fogo")
    areas = [i["area_colhida_ha"] for i in corpo["itens"] if i["area_colhida_ha"] is not None]
    assert areas == sorted(areas, reverse=True)
    assert corpo["itens"][-1]["area_colhida_ha"] is None


def test_municipios_sem_registro_no_ano(cliente):
    corpo = cliente.get(f"{BASE}/municipios", params={"ano": 1990}).json()
    assert corpo["cobertura"]["sem_registro"] == 223
    assert all(i["situacao"] == "sem_registro" for i in corpo["itens"])


@pytest.mark.parametrize(
    "caminho,params",
    [
        ("/indicadores/panorama", {"territorio": "uf:25", "ano": 1800}),
        ("/indicadores/panorama", {"territorio": "uf:25", "ano": "abc"}),
        ("/indicadores/panorama", {"territorio": "pais:1"}),
        ("/indicadores/panorama", {}),
        ("/indicadores/serie", {"territorio": PB, "indicador": "inexistente"}),
        ("/indicadores/ranking", {"nivel": "uf", "indicador": "inexistente"}),
        ("/indicadores/ranking", {"nivel": "uf", "indicador": "area_colhida_ha", "limite": 0}),
        ("/indicadores/ranking", {"nivel": "uf", "indicador": "area_colhida_ha", "limite": 101}),
        ("/indicadores/ranking", {"nivel": "uf", "indicador": "area_colhida_ha", "ordem": "x"}),
        ("/indicadores/mix", {"uf": "PBA"}),
        ("/municipios", {"ordenar": "nome; DROP TABLE x"}),
        ("/municipios", {"uf": "1"}),
    ],
)
def test_parametro_invalido_devolve_422_com_detail_texto(cliente, caminho, params):
    r = cliente.get(f"{BASE}{caminho}", params=params)
    assert r.status_code == 422
    detalhe = r.json()["detail"]
    assert isinstance(detalhe, str)
    assert detalhe.startswith("Valor inválido para «")


@pytest.mark.parametrize(
    "caminho,params",
    [
        ("/indicadores/panorama", {"territorio": "uf:25' OR '1'='1"}),
        ("/indicadores/panorama", {"territorio": "uf:25; DROP TABLE v_fato_uf"}),
        ("/indicadores/serie", {"territorio": PB, "indicador": "1;DROP TABLE x"}),
        (
            "/indicadores/serie",
            {"territorio": PB, "indicador": "produtividade_t_ha FROM v_fato_uf --"},
        ),
        ("/indicadores/ranking", {"nivel": "uf' OR '1'='1", "indicador": "area_colhida_ha"}),
        ("/indicadores/ranking", {"nivel": "uf", "indicador": "area_colhida_ha", "uf": "P'"}),
        ("/indicadores/mix", {"uf": "' OR 1=1 --"}),
        ("/municipios", {"uf": "PB' OR '1'='1"}),
        ("/municipios", {"ordem": "asc; DROP TABLE x"}),
    ],
)
def test_injecao_de_sql_nao_gera_erro_500(cliente, caminho, params):
    r = cliente.get(f"{BASE}{caminho}", params=params)
    assert r.status_code in (404, 422)
    assert isinstance(r.json()["detail"], str)
    assert cliente.get(f"{BASE}/indicadores/panorama", params={"territorio": PB}).status_code == 200


def test_ids_dos_enums_existem_no_catalogo_ou_sao_colunas_fisicas(cliente):
    catalogo = {
        i["id"]
        for i in carregar_indicadores_de(RAIZ / "config" / "indicadores.yaml")["indicadores"]
    }
    fisicas = {"quantidade_produzida_t", "area_colhida_ha"}
    for item in IndicadorRanking:
        assert item.value in catalogo | fisicas
    series_fisicas = {"produtividade_t_ha", "nivel_suavizado_t_ha", "oscilacao_t_ha"} | fisicas
    assert {i.value for i in IndicadorSerie} == series_fisicas


def test_503_quando_dados_ausentes(tmp_path):
    app = create_app(Settings(data_dir=tmp_path, static_dir=tmp_path / "x"))
    r = TestClient(app).get(f"{BASE}/indicadores/panorama", params={"territorio": PB})
    assert r.status_code == 503


def test_ranking_de_ufs_por_desvio_contra_o_grupo_bate_com_o_panorama(cliente):
    corpo = cliente.get(
        f"{BASE}/indicadores/ranking",
        params={"nivel": "uf", "indicador": "desvio_vs_grupo", "ano": 2023, "limite": 30},
    ).json()
    por_id = {item["territorio_id"]: item["valor"] for item in corpo["itens"]}
    assert por_id[PB] == pytest.approx(3.41, abs=0.01)
    valores = [item["valor"] for item in corpo["itens"] if item["valor"] is not None]
    assert valores == sorted(valores, reverse=True)


def test_municipios_filtrados_por_microrregiao(cliente):
    todos = cliente.get(f"{BASE}/municipios", params={"ano": 2023}).json()
    corpo = cliente.get(f"{BASE}/municipios", params={"ano": 2023, "micro": "25021"}).json()
    assert 0 < len(corpo["itens"]) < len(todos["itens"])
    assert {item["microrregiao"] for item in corpo["itens"]} == {"25021"}
    assert sum(corpo["cobertura"].values()) == len(corpo["itens"])
    assert all(item["microrregiao"] is not None for item in todos["itens"])


def test_municipios_com_microrregiao_inexistente_devolve_404(cliente):
    r = cliente.get(f"{BASE}/municipios", params={"micro": "99999"})
    assert r.status_code == 404


def test_municipios_com_microrregiao_malformada_devolve_422(cliente):
    r = cliente.get(f"{BASE}/municipios", params={"micro": "25021; DROP"})
    assert r.status_code == 422
