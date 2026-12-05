import json
import re
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from canavis_api.composicao import create_app
from canavis_api.settings import Settings

RAIZ = Path(__file__).resolve().parents[3]
TERMOS = json.loads((RAIZ / "config" / "termos-proibidos.json").read_text(encoding="utf-8"))
CHAVES_DE_TEXTO = {
    "texto",
    "limitacoes",
    "titulo",
    "definicao",
    "formula",
    "tratamento_ausencia",
    "licenca",
    "nota",
    "nome",
    "detail",
    "rotulo",
    "origem",
    "periodicidade",
    "unidade",
    "grupo",
    "nome_tecnico",
}
CHAVE_ISENTA_NA_METODOLOGIA = "nome_tecnico"
CAMINHO_COM_NOME_TECNICO = "/api/v1/metodologia"
VALORES_DE_MAQUINA = {"snapshot", "ao_vivo"}


def _padroes():
    return [
        (item["id"], re.compile(item["padrao"], re.IGNORECASE if item["ignorar_caixa"] else 0))
        for item in TERMOS["padroes"]
    ]


def _textos(valor, chave=None, isentar_nome_tecnico=False):
    if isinstance(valor, dict):
        for k, v in valor.items():
            yield from _textos(v, k, isentar_nome_tecnico)
    elif isinstance(valor, list):
        for item in valor:
            yield from _textos(item, chave, isentar_nome_tecnico)
    elif (
        isinstance(valor, str)
        and chave in CHAVES_DE_TEXTO
        and valor not in VALORES_DE_MAQUINA
        and not (isentar_nome_tecnico and chave == CHAVE_ISENTA_NA_METODOLOGIA)
    ):
        yield valor


def achados(payload, isentar_nome_tecnico=False):
    return sorted(
        {
            (identificador, texto[:90])
            for texto in _textos(payload, None, isentar_nome_tecnico)
            for identificador, padrao in _padroes()
            if padrao.search(texto)
        }
    )


@pytest.fixture(scope="module")
def cliente():
    return TestClient(
        create_app(
            Settings(
                data_dir=RAIZ / "data" / "processed",
                static_dir=RAIZ / "sem-static",
                external_dir=RAIZ / "data" / "external",
            )
        )
    )


def test_a_lista_de_termos_proibidos_compila_e_pega_o_jargao():
    ids = {identificador for identificador, _ in _padroes()}
    assert {"adr", "codigo-de-regra", "camadas-de-dados", "rotulo-de-grupo-sem-acento"} <= ids
    amostra = {"texto": "Regra R12 do ADR 0004 usa o snapshot em media escala (p_adj)."}
    assert {identificador for identificador, _ in achados(amostra)} >= {
        "adr",
        "codigo-de-regra",
        "camadas-de-dados",
        "rotulo-de-grupo-sem-acento",
        "estatistica-interna",
    }


def test_texto_comum_nao_dispara_nenhum_padrao():
    amostra = {
        "texto": "Em 2023, a produtividade ficou 12,00% abaixo da média das UFs de porte parecido.",
        "limitacoes": ["Os testes não confirmam uma mudança de patamar na série."],
    }
    assert achados(amostra) == []


@pytest.mark.parametrize(
    "caminho",
    [
        "/api/v1/fontes",
        "/api/v1/insights?territorio=uf:25&ano=2023&ref=grupo&meta=70&mercado=true",
        "/api/v1/insights?territorio=uf:25&ano=2023&ref=selecao&mercado=true",
        "/api/v1/insights?territorio=uf:35&ano=2021&ref=grupo&mercado=true",
        "/api/v1/insights?territorio=uf:12&ano=2010&ref=grupo",
        "/api/v1/insights?territorio=uf:25&ano=1900",
        "/api/v1/prioridades?uf=PB&ano=2023&mercado=true",
        "/api/v1/prioridades?uf=AC&ano=2023&mercado=true",
        "/api/v1/prioridades?uf=PB&ano=1900",
        "/api/v1/cenarios/simular?uf=PB&ano=2023&ref=grupo",
        "/api/v1/cenarios/simular?uf=PB&ano=2023&ref=selecao&meta=70&cambio=5.5&ice=20",
        "/api/v1/mercado/cambio",
        "/api/v1/mercado/acucar",
        "/api/v1/mercado/paises",
        "/api/v1/mercado/cot",
    ],
)
def test_textos_servidos_pela_api_nao_trazem_jargao_interno(cliente, caminho):
    resposta = cliente.get(caminho)
    assert resposta.status_code == 200, resposta.text
    assert achados(resposta.json()) == []


def test_a_metodologia_so_isenta_o_campo_nome_tecnico(cliente):
    resposta = cliente.get(CAMINHO_COM_NOME_TECNICO)
    assert resposta.status_code == 200, resposta.text
    payload = resposta.json()
    assert achados(payload, isentar_nome_tecnico=True) == []
    nomes = [
        item["nome_tecnico"]
        for secao in ("indicadores", "limitacoes")
        for item in payload[secao]
        if item.get("nome_tecnico")
    ]
    assert len(nomes) >= 6
    assert achados(payload) != []


def test_a_isencao_nao_cobre_outros_campos_nem_outros_caminhos():
    amostra = {"nome_tecnico": "Theil-Sen e Chow", "texto": "Teste de Chow com Theil-Sen"}
    assert {i for i, _ in achados(amostra)} == {"estatistica-interna", "metodo-estatistico"}
    assert {t for _, t in achados(amostra, isentar_nome_tecnico=True)} == {
        "Teste de Chow com Theil-Sen"
    }
    assert achados({"nome_tecnico": "Theil-Sen"}) != []


def test_nenhuma_outra_resposta_traz_nome_tecnico(cliente):
    for caminho in ("/api/v1/fontes", "/api/v1/indicadores/tendencias?nivel=uf&janela=21"):
        resposta = cliente.get(caminho)
        assert "nome_tecnico" not in resposta.text


@pytest.mark.parametrize(
    "texto",
    [
        "com intervalo de confiança de 95%",
        "o Intervalo de Confiança aproximado",
        "confiança de 95% na inclinação",
        "Intervalo de 95%",
        "IC 95%",
        "IC95",
    ],
)
def test_a_lista_pega_intervalo_de_confianca_e_variantes(texto):
    assert "intervalo-de-confianca" in {i for i, _ in achados({"texto": texto})}


def test_margem_de_incerteza_passa():
    assert achados({"texto": "A margem de incerteza vai de 1,1 a 2,4 t/ha."}) == []
