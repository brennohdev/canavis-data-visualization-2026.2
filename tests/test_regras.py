import json
import re
from dataclasses import asdict, replace
from pathlib import Path

import pytest
import yaml

from canavis.domain.regras import Contexto, Limiares, Tendencia, avaliar, priorizar

RAIZ = Path(__file__).resolve().parents[1]
CATALOGO = yaml.safe_load((RAIZ / "config" / "regras.yaml").read_text(encoding="utf-8"))
LIMITES = Limiares(**CATALOGO["limiares"])
GOLDEN = RAIZ / "tests" / "fixtures" / "regras" / "textos.json"
BASE = Contexto(
    territorio="Paraíba",
    ano=2023,
    produtividade=60,
    area=2000,
    referencia="média ponderada da seleção",
    desvio=-12,
    pares=6,
    fontes=(("IBGE PAM", 2023, "2023"), ("CONAB", 2026, "2026/27 (estimativa)")),
    municipios=(82, 140, 1, 0),
    serie=tuple((ano, 70.0) for ano in range(2014, 2023)) + ((2023, 60),),
    tendencias={
        5: Tendencia("sobe", 1, 0.1, 1.9, "estavel"),
        10: Tendencia("cai", -1, -1.9, -0.1, "cai"),
    },
    meta=85,
    micros=(("A", 40), ("B", 60), ("C", 60)),
    industrial=True,
    safra="2023/24",
    share=27.54,
    shares_ufs=(30, 40, 50),
    mercado=(15, 22, 5, "2023-12-22", 2),
    paises=(("Índia", "exportações", "2023/24", 110, 100),),
    quebra_ano=2013,
)
CASOS = {
    "completo": BASE,
    "selecao_vazia": Contexto("Paraíba", 2023),
    "lacunas": replace(
        BASE,
        municipios=(4, 1, 1, 94),
        pares=4,
        serie=((2014, 70), (2023, 60)),
        share=None,
        meta=None,
        mercado=None,
        fontes_fora=("ICE/PTAX",),
        paises=(),
        quebra_ano=None,
    ),
}


REGRAS_DE_CENARIO = {"R17", "R18"}
@pytest.mark.parametrize(
    "regra", [r for r in CATALOGO["regras"] if r not in REGRAS_DE_CENARIO]
)
def test_cada_regra_tem_evidencia_e_texto(regra):
    encontrados = [i for c in CASOS.values() for i in avaliar(c, LIMITES) if i.regra_id == regra]
    assert encontrados
    for item in encontrados:
        assert item.texto
        assert item.funcao in {"descrever", "destacar", "sugerir"}


@pytest.mark.parametrize("caso", tuple(CASOS))
def test_textos_dourados_e_vocabulario(caso):
    esperado = json.loads(GOLDEN.read_text(encoding="utf-8"))[caso]
    itens = avaliar(CASOS[caso], LIMITES)
    atual = json.loads(json.dumps([asdict(i) for i in itens]))
    assert atual == esperado
    proibido = r"\b(falhou|culpa|causou|garante)\b|por causa de|quebra confirmada|mude o mix"
    assert all(not re.search(proibido, " ".join((i.texto, *i.limitacoes)), re.I) for i in itens)


@pytest.mark.parametrize(
    ("campo", "valor", "regra"),
    [
        ("desvio", None, "R05"),
        ("serie", ((2023, 60),), "R06"),
        ("tendencias", {5: Tendencia("sobe", 1, 0, 2), 10: BASE.tendencias[10]}, "R07"),
        ("meta", None, "R08"),
        ("micros", (("A", 40), ("B", 60)), "R09"),
        ("mercado", None, "R11"),
        ("municipios", (4, 218, 1, 0), "R13"),
        ("mercado", (15, 22, 5, "2026-11-30", 0), "R14"),
        ("mercado", (15, 22, 5, "2023-12-22", 6), "R14"),
        ("paises", (("Índia", "exportações", "2023/24", 100, 100),), "R15"),
        ("quebra_ano", None, "R16"),
    ],
)
def test_regras_omitem_achado_sem_evidencia(campo, valor, regra):
    itens = avaliar(replace(BASE, **{campo: valor}), LIMITES)
    assert regra not in {i.regra_id for i in itens}


def test_r13_trata_area_pequena_e_priorizacao():
    itens = avaliar(replace(BASE, area=99), LIMITES)
    assert next(i for i in itens if i.regra_id == "R13").severidade == "recusa"
    selecionados = priorizar(itens, 3)
    assert len(selecionados) == 3
    assert selecionados[0].regra_id == "R14"
    assert all(i.severidade != "recusa" for i in selecionados)


@pytest.mark.parametrize(
    ("classe_sem_ultimo", "espera_nota"),
    [("estavel", True), ("sobe", False), (None, False)],
)
def test_r07_depende_da_sensibilidade_ao_ultimo_ano(classe_sem_ultimo, espera_nota):
    t5 = replace(BASE.tendencias[5], classe_sem_ultimo=classe_sem_ultimo)
    contexto = replace(BASE, tendencias=BASE.tendencias | {5: t5})
    alerta = next(i for i in avaliar(contexto, LIMITES) if i.regra_id == "R07")
    assert ("A leitura muda sem o dado de 2023." in alerta.limitacoes) is espera_nota
    assert "Os testes não confirmam uma mudança de patamar na série." in alerta.limitacoes


def test_selecao_vazia_sugere_afrouxar_e_recusa_acao():
    itens = avaliar(Contexto("Paraíba", 1900), LIMITES)
    assert "escolher outro ano ou ampliar a janela" in itens[0].texto
    assert {i.regra_id for i in itens} == {"R01", "R12"}
    assert not priorizar(itens, 3)


@pytest.mark.parametrize(("diferenca", "severidade"), [(1, "info"), (2, "atencao")])
def test_r03_diferencia_defasagem_informativa_e_alerta(diferenca, severidade):
    contexto = replace(BASE, fontes=(("PAM", 2023, "2023"), ("CONAB", 2023 + diferenca, "safra")))
    aviso = next(i for i in avaliar(contexto, LIMITES) if i.regra_id == "R03")
    assert aviso.severidade == severidade
    assert aviso.evidencias["defasagem_anos"] == diferenca


def test_r09_informa_empate_no_topo():
    destaque = next(i for i in avaliar(BASE, LIMITES) if i.regra_id == "R09")
    assert "Empate técnico entre B e C." in destaque.limitacoes


def test_r07_avisa_quando_a_leitura_robusta_diverge():
    divergente = replace(
        BASE,
        tendencias={
            5: Tendencia("sobe", 1, 0.1, 1.9, "estavel", False),
            10: BASE.tendencias[10],
        },
    )
    item = next(i for i in avaliar(divergente, LIMITES) if i.regra_id == "R07")
    assert any("menos peso a anos atípicos" in nota and "5 anos" in nota for nota in item.limitacoes)
    padrao = next(i for i in avaliar(BASE, LIMITES) if i.regra_id == "R07")
    assert not any("atípicos" in nota for nota in padrao.limitacoes)
