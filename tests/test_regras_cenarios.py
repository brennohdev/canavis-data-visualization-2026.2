import re
from dataclasses import replace
from pathlib import Path

import pytest
import yaml

from canavis.domain.regras import Limiares
from canavis.domain.regras.cenarios import ContextoMeta, ContextoPreco, ler_meta, ler_preco

RAIZ = Path(__file__).resolve().parents[1]
CATALOGO = yaml.safe_load((RAIZ / "config" / "regras.yaml").read_text(encoding="utf-8"))
LIMITES = Limiares(**CATALOGO["limiares"])
PROIBIDO = r"\b(falhou|culpa|causou|garante|prevê|previsto)\b|por causa de|quebra confirmada|mude o mix"

META = ContextoMeta(
    territorio="Paraíba",
    ano=2023,
    produtividade=64.69,
    meta=70,
    rotulo="meta informada",
    anos_atingidos=2,
    anos_total=11,
    inicio=2013,
    fim=2023,
    maximo=72,
    ano_maximo=2016,
)
BASE = ContextoPreco("base", 18.27, 5.5686, 2243, None, "01/12/2026", 9.81)
ALTERNATIVA = replace(BASE, rotulo="câmbio +10%", reais_por_t=2470, base_reais_por_t=2243)


def test_catalogo_lista_r17_e_r18_com_os_campos_da_tabela():
    for regra in ("R17", "R18"):
        assert set(CATALOGO["regras"][regra]) == {"funcao", "condicao", "modelo", "caso_limite"}


def test_r17_meta_acima_da_produtividade_informa_falta_e_anos_atingidos():
    item = ler_meta(META, LIMITES)
    assert item.regra_id == "R17"
    assert item.funcao == "destacar"
    assert item.severidade == "atencao"
    assert "faltaram 5,31 t/ha (7,59% da meta)" in item.texto
    assert "A meta foi atingida em 2 de 11 anos entre 2013 e 2023." in item.limitacoes
    assert item.evidencias["meta_t_ha"] == 70
    assert item.evidencias["distancia_t_ha"] == pytest.approx(-5.31)


def test_r17_meta_abaixo_do_realizado_e_piso_de_manutencao():
    item = ler_meta(replace(META, meta=60), LIMITES)
    assert "ficou 4,69 t/ha acima" in item.texto
    assert item.severidade == "info"
    assert "Uma meta abaixo do realizado funciona como piso de manutenção." in item.limitacoes


def test_r17_meta_dentro_da_tolerancia_esta_em_linha():
    item = ler_meta(replace(META, meta=64.5), LIMITES)
    assert "ficou em linha" in item.texto
    assert item.severidade == "info"


def test_r17_meta_acima_de_todo_o_historico_cita_o_maximo():
    item = ler_meta(replace(META, meta=80, anos_atingidos=0), LIMITES)
    assert (
        "Nenhum ano de 2013 a 2023 chegou a essa meta; o máximo foi 72,00 t/ha em 2016."
        in item.limitacoes
    )


def test_r17_meta_igual_ao_pico_avisa_que_e_um_ano_isolado():
    item = ler_meta(replace(META, meta=72), LIMITES)
    assert any("pico da própria série" in nota for nota in item.limitacoes)


@pytest.mark.parametrize(("parte", "avisa"), [(56.15, True), (49.9, False)])
def test_r17_referencia_dominada_por_uma_uf_avisa_so_acima_do_limiar(parte, avisa):
    item = ler_meta(replace(META, dominante=("São Paulo", parte)), LIMITES)
    assert any("dominada por São Paulo" in nota for nota in item.limitacoes) is avisa


def test_r17_sem_anos_na_janela_nao_afirma_contagem():
    item = ler_meta(replace(META, anos_total=0, anos_atingidos=0), LIMITES)
    assert not any("foi atingida" in nota for nota in item.limitacoes)


@pytest.mark.parametrize("contexto", [BASE, ALTERNATIVA, replace(ALTERNATIVA, reais_por_t=2243)])
def test_r18_sempre_traz_a_ressalva_nao_e_previsao(contexto):
    item = ler_preco(contexto, LIMITES)
    assert item.regra_id == "R18"
    assert "não é previsão" in item.texto


def test_r18_base_informa_data_conversao_e_variacao_de_90_dias():
    item = ler_preco(BASE, LIMITES)
    assert item.texto.startswith("Em 01/12/2026, o açúcar a 18,27 US¢/lb na bolsa de Nova York (ICE) e o dólar a R$ 5,57")
    assert "R$ 2.243/t" in item.texto
    assert "subiu 9,81%" in item.texto
    assert item.severidade == "info"
    assert "variacao_base_pct" not in item.evidencias


def test_r18_base_sem_variacao_de_90_dias_omite_o_trecho():
    item = ler_preco(replace(BASE, variacao_90_dias=None), LIMITES)
    assert "90 dias" not in item.texto


def test_r18_alternativa_forte_compara_com_a_base_e_vira_pergunta_ao_comercial():
    item = ler_preco(ALTERNATIVA, LIMITES)
    assert "10,12% acima da base (R$ 2.243/t)" in item.texto
    assert item.severidade == "atencao"
    assert "Serve de pergunta para o comercial, não de recomendação de mix." in item.limitacoes
    assert item.evidencias["variacao_base_pct"] == pytest.approx(10.12, abs=0.01)


def test_r18_alternativa_pequena_nao_vira_pergunta_ao_comercial():
    item = ler_preco(replace(ALTERNATIVA, reais_por_t=2300), LIMITES)
    assert item.severidade == "info"
    assert not any("comercial" in nota for nota in item.limitacoes)


def test_r18_valor_igual_a_base_diz_igual():
    assert "igual à base" in ler_preco(replace(ALTERNATIVA, reais_por_t=2243), LIMITES).texto


def test_vocabulario_calibrado_nos_textos_de_cenario():
    itens = [
        ler_meta(META, LIMITES),
        ler_meta(replace(META, meta=80, dominante=("São Paulo", 60)), LIMITES),
        ler_preco(BASE, LIMITES),
        ler_preco(ALTERNATIVA, LIMITES),
    ]
    for item in itens:
        assert not re.search(PROIBIDO, " ".join((item.texto, *item.limitacoes)), re.I)
def test_r18_variacao_de_exatos_10_por_cento_conta_como_forte_mesmo_com_ruido_de_ponto_flutuante():
    item = ler_preco(replace(ALTERNATIVA, reais_por_t=2243 * 1.1 - 1e-9), LIMITES)
    assert item.severidade == "atencao"
