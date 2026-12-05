import json
import re
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from canavis_api.composicao import create_app
from canavis_api.dominio.cenarios import LIMITES_CAMBIO, LIMITES_ICE, LIMITES_META
from canavis_api.settings import Settings

RAIZ = Path(__file__).resolve().parents[3]
BUSCA_TS = RAIZ / "apps" / "web" / "src" / "lib" / "busca.ts"
URL = "/api/v1/cenarios/simular"


def _cliente(external_dir=RAIZ / "data" / "external"):
    return TestClient(
        create_app(
            Settings(
                data_dir=RAIZ / "data" / "processed",
                static_dir=RAIZ / "sem-static",
                external_dir=external_dir,
                catalog_file=RAIZ / "config" / "indicadores.yaml",
                regras_file=RAIZ / "config" / "regras.yaml",
            )
        )
    )


@pytest.fixture(scope="module")
def cliente():
    return _cliente()


def _por_id(itens):
    return {item["id"]: item for item in itens}


def test_pb_2023_traz_base_e_dois_alternativos_com_os_valores_da_tabela_32(cliente):
    resposta = cliente.get(URL, params={"ano": 2023})
    assert resposta.status_code == 200, resposta.text
    corpo = resposta.json()
    assert (corpo["uf"], corpo["ano"], corpo["ativo"]) == ("PB", 2023, False)
    assert corpo["produtividade_t_ha"] == pytest.approx(64.69, abs=0.01)
    metas = _por_id(corpo["metas"])
    assert list(metas) == ["base", "alt1", "alt2"]
    assert metas["base"]["meta_t_ha"] == pytest.approx(62.56, abs=0.01)
    assert metas["base"]["distancia_t_ha"] == pytest.approx(2.13, abs=0.01)
    assert metas["alt1"]["meta_t_ha"] == pytest.approx(77.90, abs=0.01)
    assert metas["alt1"]["distancia_t_ha"] == pytest.approx(-13.21, abs=0.01)
    assert metas["alt2"]["meta_t_ha"] == pytest.approx(64.69, abs=0.01)
    assert (corpo["inicio_janela"], corpo["fim_janela"]) == (2013, 2023)
    assert any("São Paulo" in nota for nota in metas["alt1"]["leitura"]["limitacoes"])


def test_p2_converte_ice_e_ptax_e_as_alternativas_variam_exatamente_o_combinado(cliente):
    precos = _por_id(cliente.get(URL, params={"ano": 2023}).json()["precos"])
    base = precos["base"]
    esperado = base["ice_us_centavos_lb"] * 22.0462 * base["cambio_reais_por_us"]
    assert base["reais_por_t"] == pytest.approx(esperado)
    assert base["us_por_t"] == pytest.approx(base["ice_us_centavos_lb"] * 22.0462)
    assert precos["alt1"]["variacao_base_pct"] == pytest.approx(10)
    assert precos["alt1"]["cambio_reais_por_us"] == pytest.approx(base["cambio_reais_por_us"] * 1.1)
    assert precos["alt2"]["variacao_base_pct"] == pytest.approx(-15)
    assert precos["alt2"]["ice_us_centavos_lb"] == pytest.approx(base["ice_us_centavos_lb"] * 0.85)


def test_todo_texto_de_p2_traz_a_ressalva_nao_e_previsao(cliente):
    corpo = cliente.get(URL, params={"meta": 65, "cambio": 6.2, "ice": 14}).json()
    assert corpo["precos"]
    for preco in corpo["precos"]:
        assert "não é previsão" in preco["leitura"]["texto"]
    assert any("não é previsão" in item["texto"] for item in corpo["leitura"])


def test_mudar_o_parametro_muda_o_texto_e_a_leitura_nao_so_o_numero(cliente):
    abaixo = cliente.get(URL, params={"meta": 70}).json()
    acima = cliente.get(URL, params={"meta": 55}).json()
    texto_abaixo = abaixo["leitura"][0]["texto"]
    texto_acima = acima["leitura"][0]["texto"]
    assert "faltaram" in texto_abaixo and "faltaram" not in texto_acima
    assert "acima" in texto_acima
    assert abaixo["leitura"][0]["severidade"] != acima["leitura"][0]["severidade"]
    queda = cliente.get(URL, params={"ice": 12}).json()
    alta = cliente.get(URL, params={"ice": 25}).json()
    assert "abaixo da base" in queda["leitura"][1]["texto"]
    assert "acima da base" in alta["leitura"][1]["texto"]


def test_cenario_ativo_aparece_por_ultimo_e_ocupa_a_leitura(cliente):
    corpo = cliente.get(URL, params={"meta": 65, "cambio": 6}).json()
    assert corpo["ativo"] is True
    assert [m["id"] for m in corpo["metas"]] == ["base", "alt1", "alt2", "ativo"]
    assert [p["id"] for p in corpo["precos"]] == ["base", "alt1", "alt2", "ativo"]
    ativo = _por_id(corpo["precos"])["ativo"]
    base = _por_id(corpo["precos"])["base"]
    assert ativo["cambio_reais_por_us"] == 6
    assert ativo["ice_us_centavos_lb"] == pytest.approx(base["ice_us_centavos_lb"])
    assert corpo["leitura"][0]["evidencias"]["meta_t_ha"] == 65


def test_a_mesma_url_reabre_identica(cliente):
    params = {"uf": "PB", "ano": 2022, "ref": "selecao", "meta": 68, "cambio": 5.9, "ice": 17.5}
    primeira = cliente.get(URL, params=params).json()
    segunda = _cliente().get(URL, params=params).json()
    assert json.dumps(primeira, sort_keys=True) == json.dumps(segunda, sort_keys=True)


def test_ref_selecao_troca_a_base_e_o_primeiro_alternativo(cliente):
    grupo = _por_id(cliente.get(URL, params={"ref": "grupo"}).json()["metas"])
    selecao = _por_id(cliente.get(URL, params={"ref": "selecao"}).json()["metas"])
    assert selecao["base"]["meta_t_ha"] == pytest.approx(grupo["alt1"]["meta_t_ha"])
    assert selecao["alt1"]["meta_t_ha"] == pytest.approx(grupo["base"]["meta_t_ha"])


@pytest.mark.parametrize(
    ("params", "parametro"),
    [
        ({"meta": 39.9}, "meta"),
        ({"meta": 100.1}, "meta"),
        ({"cambio": 1.99}, "cambio"),
        ({"cambio": 10.01}, "cambio"),
        ({"ice": 4.9}, "ice"),
        ({"ice": 60.1}, "ice"),
    ],
)
def test_limites_fora_da_faixa_dao_422_com_a_faixa_na_mensagem(cliente, params, parametro):
    resposta = cliente.get(URL, params=params)
    assert resposta.status_code == 422
    assert f"«{parametro}»" in resposta.json()["detail"]
    assert "informe de" in resposta.json()["detail"]


@pytest.mark.parametrize(
    "params", [{"meta": 40}, {"meta": 100}, {"cambio": 2}, {"cambio": 10}, {"ice": 5}, {"ice": 60}]
)
def test_limites_sao_inclusivos(cliente, params):
    assert cliente.get(URL, params=params).status_code == 200


@pytest.mark.parametrize(
    ("params", "status"),
    [
        ({"meta": "abc"}, 422),
        ({"meta": "nan"}, 422),
        ({"ref": "participacao"}, 422),
        ({"uf": "P"}, 422),
        ({"uf": "ZZ"}, 404),
        ({"ano": 1900}, 404),
    ],
)
def test_entradas_invalidas_preservam_o_contrato_de_erro(cliente, params, status):
    resposta = cliente.get(URL, params=params)
    assert resposta.status_code == status
    assert set(resposta.json()) == {"detail"}


def test_sem_mercado_devolve_so_a_parte_de_metas(tmp_path):
    resposta = _cliente(tmp_path).get(URL, params={"meta": 65, "cambio": 6})
    assert resposta.status_code == 200
    corpo = resposta.json()
    assert corpo["precos"] == []
    assert corpo["data_preco"] is None
    assert len(corpo["leitura"]) == 1
    assert corpo["leitura"][0]["regra_id"] == "R17"


def test_limites_do_dominio_batem_com_busca_ts():
    texto = BUSCA_TS.read_text(encoding="utf-8")
    for nome, limites in (
        ("META", LIMITES_META),
        ("CAMBIO", LIMITES_CAMBIO),
        ("ICE", LIMITES_ICE),
    ):
        achado = re.search(
            rf"export const LIMITES_{nome} = \{{ min: ([\d.]+), max: ([\d.]+) \}}", texto
        )
        assert achado is not None, nome
        assert (float(achado.group(1)), float(achado.group(2))) == limites


def test_prioridades_com_recusa_continua_disponivel_para_a_tela(cliente):
    resposta = cliente.get("/api/v1/prioridades", params={"uf": "PB", "ano": 1900})
    assert [i["regra_id"] for i in resposta.json()["itens"]] == ["R12"]


def test_serie_da_janela_acompanha_as_metas_atingidas(cliente):
    corpo = cliente.get(URL, params={"ano": 2023}).json()
    assert [p["ano"] for p in corpo["serie"]] == list(range(2013, 2024))
    alt2 = _por_id(corpo["metas"])["alt2"]
    assert alt2["meta_t_ha"] == pytest.approx(max(p["valor"] for p in corpo["serie"]))
    base = _por_id(corpo["metas"])["base"]
    atingidos = sum(p["valor"] >= base["meta_t_ha"] for p in corpo["serie"])
    assert base["anos_atingidos"] == atingidos
    assert base["anos_total"] == 11
