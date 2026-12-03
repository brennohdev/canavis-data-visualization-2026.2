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
}
VALORES_DE_MAQUINA = {"snapshot", "ao_vivo"}


def _padroes():
    return [
        (item["id"], re.compile(item["padrao"], re.IGNORECASE if item["ignorar_caixa"] else 0))
        for item in TERMOS["padroes"]
    ]


def _textos(valor, chave=None):
    if isinstance(valor, dict):
        for k, v in valor.items():
            yield from _textos(v, k)
    elif isinstance(valor, list):
        for item in valor:
            yield from _textos(item, chave)
    elif isinstance(valor, str) and chave in CHAVES_DE_TEXTO and valor not in VALORES_DE_MAQUINA:
        yield valor


def achados(payload):
    return sorted(
        {
            (identificador, texto[:90])
            for texto in _textos(payload)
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
        "/api/v1/metodologia",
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
